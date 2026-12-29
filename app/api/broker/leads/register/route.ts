import { requireAccount } from '@/lib/firebase/server';
import { apiError } from '@/lib/api-utils';
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';

import { BrokerLeadRecord } from '@/types/broker-system';

// Zod Schema kiểm thực dữ liệu đầu vào nghiêm ngặt theo chuẩn AGENTS.md
const RegisterLeadSchema = z.object({
  brokerId: z.string().min(1, 'Thiếu brokerId của môi giới'),
  brokerCode: z.string().min(1, 'Thiếu brokerCode định danh'),
  customerName: z.string().min(2, 'Tên khách hàng tối thiểu 2 ký tự').max(100),
  phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
  targetPropertyCode: z.string().min(2, 'Thiếu mã BĐS quan tâm'),
  listingId: z.string().optional(),
  budget: z.number().optional(),
  notes: z.string().max(1000).optional(),
  proofImageUrls: z.array(z.string()).optional(),
});

/**
 * Chuẩn hóa số điện thoại Việt Nam về định dạng 10 số (bắt đầu bằng 0)
 */
function normalizeVietnamesePhone(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  let normalized = digits;

  // Chuyển +84xxxxxxxxx hoặc 84xxxxxxxxx thành 0xxxxxxxxx
  if (normalized.startsWith('84') && normalized.length === 11) {
    normalized = '0' + normalized.slice(2);
  }

  // Kiểm tra đầu số di động hợp lệ tại Việt Nam (03, 05, 07, 08, 09) và độ dài 10 số
  const vnPhoneRegex = /^0(3|5|7|8|9)\d{8}$/;
  if (!vnPhoneRegex.test(normalized)) {
    return null;
  }

  return normalized;
}

/**
 * Tạo chuỗi SHA-256 từ số điện thoại để đối soát chống trùng lặp bảo mật
 */
function hashPhoneNumber(phone: string): string {
  return crypto.createHash('sha256').update(phone).digest('hex');
}

/**
 * Tạo số điện thoại dạng che (0912.xxx.789) để hiển thị công khai trên CRM
 */
function maskPhoneNumber(phone: string): string {
  if (phone.length === 10) {
    return `${phone.slice(0, 4)}.xxx.${phone.slice(7)}`;
  }
  return phone.replace(/(\d{3,4})\d{3}(\d{3})/, '$1.xxx.$2');
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Kiểm thực Schema đầu vào
    const parseResult = RegisterLeadSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_INPUT',
            message: parseResult.error.errors[0]?.message || 'Dữ liệu đăng ký không hợp lệ',
          },
        },
        { status: 400 }
      );
    }

    const {
      brokerId: inputBrokerId,
      brokerCode: inputBrokerCode,
      customerName,
      phone: rawPhone,
      targetPropertyCode,
      listingId,
      budget,
      notes,
      proofImageUrls,
    } = parseResult.data;

    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { account, db: supabase } = session;
    if (account.role !== 'admin' && (!['agent','broker','tpkd'].includes(account.businessRole) || account.verification_status !== 'verified')) {
      return apiError('Cần tài khoản CTV đã duyệt.', 'FORBIDDEN', 403);
    }
    const brokerId = account.id;
    const brokerCode = account.agent_code;
    if (!brokerCode) return apiError('Tài khoản chưa được cấp mã MG.', 'NO_CODE', 403);

    // 2. Chuẩn hóa số điện thoại
    const normalizedPhone = normalizeVietnamesePhone(rawPhone);
    if (!normalizedPhone) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_PHONE_FORMAT',
            message: 'Số điện thoại không đúng định dạng di động Việt Nam (10 số, bắt đầu bằng 03, 05, 07, 08, 09).',
          },
        },
        { status: 400 }
      );
    }

    // 3. Tạo SHA-256 Hash & Số điện thoại dạng che
    const phoneHash = hashPhoneNumber(normalizedPhone);
    const maskedPhone = maskPhoneNumber(normalizedPhone);

    const now = new Date();
    const nowIso = now.toISOString();

    // 4. KIỂM TRA XUNG ĐỘT TRÙNG KHÁCH (COLLISION DETECTION)
    const { data, error: lookupError } = await supabase.from('broker_leads')
      .select('broker_id,broker_code,protection_expires_at')
      .eq('target_property_code', targetPropertyCode)
      .eq('phone_hash', phoneHash)
      .eq('protection_status', 'active')
      .gt('protection_expires_at', nowIso)
      .limit(1).maybeSingle();
    if (lookupError) return apiError('Chưa kiểm tra được khách trùng.', 'LOOKUP_FAILED', 503);
    const conflictingLead = data;
    if (conflictingLead && conflictingLead.broker_id !== brokerId) {
      const expiresAt = conflictingLead.protection_expires_at || new Date(Date.now() + 48 * 3600 * 1000).toISOString();
      const daysRemaining = Math.max(
        1,
        Math.ceil((new Date(expiresAt).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      );

      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'COLLISION_DETECTED',
            message: `Khách hàng (${maskedPhone}) đã được bảo lưu với BĐS ${targetPropertyCode} bởi môi giới ${conflictingLead.broker_code} trong thời hạn bảo hộ (còn ${daysRemaining} ngày).`,
            details: {
              targetPropertyCode,
              maskedPhone,
              existingBrokerCode: conflictingLead.broker_code,
              protectionExpiresAt: expiresAt,
              daysRemaining,
              disputeAllowed: true, // Cho phép nộp LeadDisputeModal
            },
          },
        },
        { status: 409 }
      );
    }

    // 6. KHÔNG BỊ TRÙNG LẶP -> TẠO BẢN GHI ĐĂNG KÝ BẢO LƯU MỚI (Hạn 72 giờ theo quy chế)
    const registrationCode = `REG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(); // 72 giờ

    const newLeadRecord: BrokerLeadRecord = {
      id: `lead-${Date.now()}`,
      registration_code: registrationCode,
      broker_id: brokerId,
      broker_code: brokerCode,
      customer_name: customerName.trim(),
      phone_hash: phoneHash,
      masked_phone: maskedPhone,
      listing_id: listingId || targetPropertyCode,
      target_property_code: targetPropertyCode,
      funnel_stage: 'new',
      proof_image_urls: proofImageUrls || [],
      protection_status: 'active',
      protection_days_remaining: 3, // 72h = 3 ngày
      protection_expires_at: expiresAt,
      budget: budget || undefined,
      notes: notes?.trim() || undefined,
      created_at: nowIso,
      updated_at: nowIso,
    };

    // Thử ghi vào Supabase
    try {

      const { data: persisted, error: saveError } = await supabase.from('broker_leads').insert({
        registration_code: newLeadRecord.registration_code,
        broker_id: newLeadRecord.broker_id,
        broker_code: newLeadRecord.broker_code,
        customer_name: newLeadRecord.customer_name,
        phone_hash: newLeadRecord.phone_hash,
        masked_phone: newLeadRecord.masked_phone,
        listing_id: newLeadRecord.listing_id,
        target_property_code: newLeadRecord.target_property_code,
        funnel_stage: newLeadRecord.funnel_stage,
        proof_image_urls: newLeadRecord.proof_image_urls,
        protection_status: newLeadRecord.protection_status,
        protection_expires_at: newLeadRecord.protection_expires_at,
        budget: newLeadRecord.budget,
        notes: newLeadRecord.notes,
      }).select('id').single();
      if (!saveError && persisted) newLeadRecord.id = persisted.id;
      if (saveError) return apiError('Chưa lưu được khách.', 'SAVE_FAILED', 503);
    } catch {
      return apiError('Chưa lưu được khách.', 'SAVE_FAILED', 503);
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: newLeadRecord.id,
          registrationCode: newLeadRecord.registration_code,
          customerName: newLeadRecord.customer_name,
          maskedPhone: newLeadRecord.masked_phone,
          targetPropertyCode: newLeadRecord.target_property_code,
          funnelStage: newLeadRecord.funnel_stage,
          protectionStatus: newLeadRecord.protection_status,
          protectionExpiresAt: newLeadRecord.protection_expires_at,
          protectionDaysRemaining: 3,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[BrokerLeads API] Internal error:', err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Lỗi xử lý đăng ký bảo lưu khách hàng.',
        },
      },
      { status: 500 }
    );
  }
}

