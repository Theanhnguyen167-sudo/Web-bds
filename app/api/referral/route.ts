import { requireAccount, serverDatabase } from '@/lib/firebase/server';
import { apiError } from '@/lib/api-utils';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { CODE_REGEX, formatMgCode } from '@/lib/identification';

export async function GET(req: Request) {
  try {

    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');
    const agentCodeParam = searchParams.get('agent_code') || searchParams.get('agentCode');

    // ── XỬ LÝ 1: MÔI GIỚI XEM DANH SÁCH "KHÁCH HÀNG CỦA TÔI" ──
    if (action === 'clients' && agentCodeParam) {
      const standardAgentCode = formatMgCode(agentCodeParam.trim());

      const session = await requireAccount(req);
      if (session.response) return session.response;
      if (session.account.role !== 'admin' && (!standardAgentCode || session.account.agent_code !== standardAgentCode || session.account.verification_status !== 'verified')) {
        return apiError('Không thể xem khách của tài khoản khác.', 'FORBIDDEN', 403);
      }
      // Query bảng users theo referred_by_agent_code
      const { data: clients, error } = await session.db
        .from('users')
        .select('id, full_name, email, phone, avatar_url, referred_by_agent_code, created_at, notification_preferences, referred_at')
        .eq('referred_by_agent_code', standardAgentCode)
        .order('created_at', { ascending: false });

      if (clients && clients.length > 0) {
        return NextResponse.json({
          success: true,
          data: clients.map((c: any) => ({
            id: c.id,
            fullName: c.full_name || 'Khách hàng',
            email: c.email,
            phone: c.phone || 'Chưa cập nhật',
            avatarUrl: c.avatar_url || null,
            confirmedAt: c.referred_at || c.notification_preferences?.referred_at || c.created_at || new Date().toISOString(),
            status: 'Đã liên kết',
          })),
        });
      }

      // Dữ liệu mẫu demo trực quan nếu chưa có record trong Supabase
      if (error) return apiError('Không tải được khách hàng.', 'DB_ERROR', 503);
      return NextResponse.json({ success: true, data: [] });
    }

    const codeParam = searchParams.get('code')?.trim();

    if (!codeParam || !/^MG[- ]?[0-9]{1,5}$/i.test(codeParam)) {
      return NextResponse.json({ success: false, error: 'Thiếu mã môi giới' }, { status: 400 });
    }

    const standardCode = formatMgCode(codeParam);
    if (!CODE_REGEX.MG.test(standardCode)) {
      return NextResponse.json({ success: false, error: 'Mã môi giới không đúng định dạng (VD: MG-00102)' }, { status: 400 });
    }

    // Tra cứu trong bảng users theo agent_code
    const { data: agent, error } = await serverDatabase()
      .from('users')
      .select('id, full_name, agent_code, avatar_url')
      .eq('agent_code', standardCode)
      .eq('verification_status','verified')
      .maybeSingle();

    if (error || !agent) {
      if (error) return apiError('Không tra được mã.', 'DB_ERROR', 503);
      return NextResponse.json({ success: false, error: 'Không tìm thấy chuyên viên môi giới tương ứng với mã này' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        agentCode: agent.agent_code,
        fullName: agent.full_name || 'Chuyên viên HaNoi Realty',
        avatarUrl: agent.avatar_url || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Không thể xử lý mã giới thiệu.' }, { status: 500 });
  }
}

// POST: Người mua xác nhận chuyên viên môi giới hỗ trợ
// QUY TẮC: Nếu đã có người giới thiệu, KHÔNG âm thầm ghi đè!
export async function POST(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { db: supabase, account } = session;
    const { agentCode } = await req.json();
    if (typeof agentCode !== 'string' || !/^MG[- ]?[0-9]{1,5}$/i.test(agentCode.trim())) return apiError('Thiếu mã MG.', 'INVALID', 400);
    const standardCode = formatMgCode(agentCode || '');
    if (!CODE_REGEX.MG.test(standardCode)) {
      return NextResponse.json({ success: false, error: 'Mã môi giới không đúng định dạng' }, { status: 400 });
    }

    // 1. Kiểm tra môi giới có tồn tại

    const { data: agent, error: lookupError } = await supabase
      .from('users')
      .select('id, full_name, agent_code')
      .eq('agent_code', standardCode)
      .eq('verification_status','verified')
      .maybeSingle();

    if (lookupError) return apiError('Chưa kiểm tra được mã MG.', 'UNAVAILABLE', 503);
    if (!agent || agent.id === account.id || !agent.agent_code) return apiError('Mã MG không hợp lệ.', 'INVALID_CODE', 404);
    const agentName = agent.full_name;
    const currentBuyer = account;
    if (account.businessRole !== 'buyer') return apiError('Chỉ người mua xác nhận mã giới thiệu.', 'FORBIDDEN', 403);
    if (currentBuyer.referred_by_agent_code && currentBuyer.referred_by_agent_code !== standardCode) {
      return apiError('Đã xác nhận người giới thiệu khác.', 'CONFLICT', 409);
    }
    if (currentBuyer?.referred_by_agent_code) {
      if (currentBuyer.referred_by_agent_code === standardCode) {
        return NextResponse.json({
          success: true,
          message: 'Bạn đã kết nối với chuyên viên này trước đó.',
          data: { agentCode: standardCode, agentName },
        });
      }
      return NextResponse.json({
        success: false,
        error: `Tài khoản đã có chuyên viên môi giới hỗ trợ (${currentBuyer.referred_by_agent_code}). Không thể thay đổi người giới thiệu.`,
      }, { status: 409 });
    }

    const confirmedTime = new Date().toISOString();

    // 3. Cập nhật mã môi giới giới thiệu (referred_by_agent_code)
    if (currentBuyer) {
      const currentPreferences = currentBuyer.notification_preferences || {};
      const updatedPreferences = {
        ...currentPreferences,
        referred_by_agent_code: standardCode,
        referred_at: confirmedTime,
      };

      const { error } = await supabase
        .from('users')
        .update({
          referred_by_agent_code: standardCode,
          referred_at: confirmedTime,
          notification_preferences: updatedPreferences,
        })
        .eq('id', currentBuyer.id).is('referred_by_agent_code', null).select('id').single();
      if (error) return apiError('Chưa lưu được mã giới thiệu.', 'REFERRAL_CONFLICT', 409);
    }

    return NextResponse.json({
      success: true,
      message: `Đã kết nối thành công chuyên viên hỗ trợ: ${agentName}`,
      data: {
        agentCode: standardCode,
        agentName,
        confirmedAt: confirmedTime,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Không thể xử lý mã giới thiệu.' }, { status: 500 });
  }
}

