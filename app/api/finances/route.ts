import { requireAccount } from '@/lib/firebase/server';
import { apiError, apiSuccess } from '@/lib/api-utils';
import { z } from 'zod';
import { NextResponse } from 'next/server';

const transactionCode = z.string().min(1).max(100);

export async function GET(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { db, account } = session;
    const role = account.role;
    let query = db.from('financial_transactions').select('*').order('created_at', { ascending: false });
    if (role !== 'admin') {
      const codes = [account.agent_code, account.owner_code].filter(code => /^(MG|CN)-[0-9]+$/.test(code || ''));
      if (!codes.length) return apiSuccess({ transactions: [], bankAccounts: [], summary: {} });
      query = query.or(codes.flatMap(code => ['payer_code.eq.' + code, 'receiver_code.eq.' + code]).join(','));
    }
    const { data, error } = await query;
    if (error) throw error;
    return apiSuccess({ transactions: data, bankAccounts: [], summary: {} });
  } catch {
    return apiError('Không tải được giao dịch.', 'DB_ERROR', 503);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { db: supabase, account } = session;
    const body = await req.json();
    const parsed = z.object({ action: z.string().min(1), payload: z.record(z.unknown()).default({}) }).safeParse(body);
    if (!parsed.success) return apiError('Dữ liệu không hợp lệ.', 'INVALID', 400);
    const { action, payload } = parsed.data;
    const role = account.role;
    if (!['add_bank_account','request_reconciliation','submit_proof','approve_payout','reject_payout'].includes(action)) {
      return apiError('Thao tác không hợp lệ.', 'BAD_ACTION', 400);
    }
    if (action !== 'add_bank_account' && role !== 'admin') return apiError('Chưa đủ quyền đối soát.', 'FORBIDDEN', 403);
    if (action === 'request_reconciliation') return apiError('Chưa kết nối hệ thống đối soát.', 'UNAVAILABLE', 503);
    if (action !== 'add_bank_account' && !transactionCode.safeParse(payload?.transactionId).success) return apiError('Thiếu mã giao dịch.', 'INVALID', 422);

    if (!action) {
      return NextResponse.json({ success: false, error: 'Thiếu tham số action' }, { status: 400 });
    }

    // 1. Thêm tài khoản ngân hàng thụ hưởng
    if (action === 'add_bank_account') {
      const bank = z.object({bankName:z.string().trim().min(1).max(100),accountNumber:z.string().regex(/^\d{4,30}$/),accountHolder:z.string().trim().min(2).max(150),branch:z.string().max(100).optional()}).safeParse(payload);
      if (!bank.success) return apiError('Thông tin ngân hàng chưa hợp lệ.', 'INVALID', 422);
      const { bankName, accountNumber, accountHolder, branch } = bank.data;


      // Lưu vào Supabase user_bank_accounts nếu có
      const { error } = await supabase.from('user_bank_accounts').insert({
          user_id: account.id, bank_name: bankName,
          account_number: accountNumber,
          account_holder: accountHolder.toUpperCase().trim(),
          branch: branch || 'Hà Nội',
          is_verified: false,
          created_at: new Date().toISOString(),
        }).select('id').single();
      if (error) return apiError('Không lưu được giao dịch.', 'SAVE_FAILED', 503);

      return NextResponse.json({
        success: true,
        message: 'Đã lưu tài khoản ngân hàng thành công! Đang chờ đối chiếu CCCD chính chủ.',
        data: {
          accountNumberMasked: `${accountNumber.slice(0, 4)} **** ${accountNumber.slice(-4)}`,
        },
      });
    }

    // 2. Nộp chứng từ chuyển tiền (Ủy nhiệm chi / Biên lai)
    if (action === 'submit_proof') {
      const proof = z.object({ transactionId: transactionCode, proofImageUrl: z.string().url().max(2000), note: z.string().max(800).optional() }).safeParse(payload);
      if (!proof.success) return apiError('Chứng từ không hợp lệ.', 'INVALID', 422);
      const { transactionId, proofImageUrl, note } = proof.data;
      if (!proofImageUrl) {
        return NextResponse.json({ success: false, error: 'Thiếu ảnh chứng từ' }, { status: 400 });
      }

      const { error } = await supabase
          .from('financial_transactions')
          .update({
            proof_image_url: proofImageUrl,
            status: 'pending_confirmation',
            admin_notes: note ? `Khách gửi chứng từ: ${note}` : 'Đã nộp chứng từ chuyển khoản, chờ đối soát',
            updated_at: new Date().toISOString(),
          })
          .eq('id', transactionId).neq('status','completed').neq('status','rejected').select('id').single();
      if (error) return apiError('Không lưu được giao dịch.', 'SAVE_FAILED', 503);

      return NextResponse.json({
        success: true,
        message: 'Đã tiếp nhận chứng từ chuyển tiền! Trạng thái đang là CHỜ ĐỐI SOÁT.',
      });
    }

    // 3. Phê duyệt lệnh chi / Giải ngân (Chỉ dành cho Admin / Kế toán trưởng)
    if (action === 'approve_payout') {
      if (role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Bạn không có quyền thực hiện thao tác này' }, { status: 403 });
      }

      const { transactionId } = payload || {};
      const { error } = await supabase
          .from('financial_transactions')
          .update({
            status: 'completed',
            updated_at: new Date().toISOString(),
          })
          .eq('id', transactionId).neq('status','completed').neq('status','rejected').select('id').single();
      if (error) return apiError('Không lưu được giao dịch.', 'SAVE_FAILED', 503);

      return NextResponse.json({
        success: true,
        message: `Đã phê duyệt lệnh giải ngân thành công cho giao dịch #${transactionId}!`,
      });
    }

    // 4. Từ chối khoản chi có lý do (Chỉ dành cho Admin)
    if (action === 'reject_payout') {
      if (role !== 'admin') {
        return NextResponse.json({ success: false, error: 'Bạn không có quyền thực hiện thao tác này' }, { status: 403 });
      }

      const { transactionId, reason } = payload || {};
      if (!reason) {
        return NextResponse.json({ success: false, error: 'Bắt buộc nhập lý do từ chối' }, { status: 400 });
      }

      const { error } = await supabase
          .from('financial_transactions')
          .update({
            status: 'rejected',
            dispute_reason: reason,
            updated_at: new Date().toISOString(),
          })
          .eq('id', transactionId).neq('status','completed').neq('status','rejected').select('id').single();
      if (error) return apiError('Không lưu được giao dịch.', 'SAVE_FAILED', 503);

      return NextResponse.json({
        success: true,
        message: `Đã từ chối giao dịch #${transactionId} với lý do: ${reason}`,
      });
    }

    // 5. Gửi yêu cầu đối chiếu / giải trình


    return NextResponse.json({ success: false, error: 'Hành động không hợp lệ' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Không xử lý được giao dịch.' }, { status: 500 });
  }
}

