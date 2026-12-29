import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { CODE_REGEX } from '@/lib/identification';

export const dynamic = 'force-dynamic';

function failure(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status });
}

function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith('your-') || key.startsWith('your_')) throw new Error('Missing referral database configuration');
  return createClient(url, key, { auth: { persistSession: false } });
}

type Store = ReturnType<typeof database>;
type Profile = {
  id: string;
  role: string;
  agent_code: string | null;
  referred_by_agent_code: string | null;
  notification_preferences: { business_role?: string } | null;
};

function isAgent(profile: Pick<Profile, 'role' | 'notification_preferences'>) {
  return ['agent', 'broker', 'agency', 'tpkd'].includes(profile.notification_preferences?.business_role || profile.role);
}

async function currentProfile(req: Request, db: Store) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  const query = db.from('users').select('id,role,agent_code,referred_by_agent_code,notification_preferences');
  if (req.headers.get('x-auth-provider') === 'firebase') {
    const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (!key) throw new Error('Firebase configuration missing');
    const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(key), {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }), cache: 'no-store',
    });
    if (!response.ok) return null;
    const account = (await response.json()).users?.[0];
    if (!account?.emailVerified || !account.email) return null;
    query.eq('email', account.email);
  } else {
    const { data } = await db.auth.getUser(token);
    if (!data.user) return null;
    const direct = await query.eq('id', data.user.id).maybeSingle<Profile>();
    if (direct.error) throw direct.error;
    if (direct.data) return direct.data;
    // Older Firebase profiles were assigned a separate UUID during sync.
    if (!data.user.email_confirmed_at || !data.user.email) return null;
    const linked = await db.from('users')
      .select('id,role,agent_code,referred_by_agent_code,notification_preferences')
      .eq('email', data.user.email).maybeSingle<Profile>();
    if (linked.error) throw linked.error;
    return linked.data;
  }
  const { data, error } = await query.maybeSingle<Profile>();
  if (error) throw error;
  return data;
}

async function lookup(db: Store, code: string) {
  const { data, error } = await db.from('users')
    .select('id,role,notification_preferences,full_name,agent_code,avatar_url')
    .ilike('agent_code', code).maybeSingle();
  if (error) throw error;
  if (!data || !isAgent(data)) return null;
  return { id: data.id, agentCode: data.agent_code.toUpperCase(), fullName: data.full_name, avatarUrl: data.avatar_url };
}

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    const action = params.get('action');
    const code = params.get('code')?.trim().toUpperCase() || '';
    if (action !== 'clients' && action !== 'me') {
      if (!CODE_REGEX.MG.test(code)) return failure('Mã MG không hợp lệ', 400);
      const agent = await lookup(database(), code);
      if (!agent) return failure('Không tìm thấy môi giới', 404);
      return NextResponse.json({ success: true, data: {
        agentCode: agent.agentCode, fullName: agent.fullName, avatarUrl: agent.avatarUrl,
      } });
    }
    const db = database();
    const profile = await currentProfile(req, db);
    if (!profile) return failure('Vui lòng đăng nhập lại', 401);
    const agentCode = isAgent(profile) && profile.agent_code && CODE_REGEX.MG.test(profile.agent_code)
      ? profile.agent_code.toUpperCase() : null;
    if (action === 'me') {
      return NextResponse.json({ success: true, data: { agentCode, referredByAgentCode: profile.referred_by_agent_code } });
    }
    if (!agentCode || !CODE_REGEX.MG.test(agentCode)) return failure('Chưa có mã CTV', 403);
    const { data, error } = await db.from('users')
      .select('id,full_name,email,phone,avatar_url,referred_at')
      .ilike('referred_by_agent_code', agentCode);
    if (error) throw error;
    return NextResponse.json({ success: true, data: data.map(row => ({
      id: row.id, fullName: row.full_name || 'Khách hàng', phone: row.phone || '',
      email: row.email || '', avatarUrl: row.avatar_url, status: 'Đã liên kết',
      confirmedAt: row.referred_at,
    })) });
  } catch {
    return failure('Không đọc được dữ liệu giới thiệu. Kiểm tra kết nối và cấu hình Supabase.', 503);
  }
}

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json().catch(() => null);
    const code = body && typeof body === 'object' && 'agentCode' in body && typeof body.agentCode === 'string'
      ? body.agentCode.trim().toUpperCase() : '';
    if (!CODE_REGEX.MG.test(code)) return failure('Mã MG không hợp lệ', 400);
    const db = database();
    const buyer = await currentProfile(req, db);
    if (!buyer) return failure('Vui lòng đăng nhập lại', 401);
    const role = buyer.notification_preferences?.business_role || buyer.role;
    if (!['buyer', 'user', 'customer'].includes(role)) return failure('Chỉ khách mua được xác nhận', 403);
    const agent = await lookup(db, code);
    if (!agent || agent.id === buyer.id) return failure('Mã giới thiệu không hợp lệ', 400);

    // Compare-and-set: a concurrent confirmation cannot replace an existing link.
    let saved = buyer.referred_by_agent_code;
    if (saved === null || saved === '') {
      const update = db.from('users').update({
        referred_by_agent_code: code,
        referred_at: new Date().toISOString(),
      }).eq('id', buyer.id);
      const unlinked = saved === null
        ? update.is('referred_by_agent_code', null)
        : update.eq('referred_by_agent_code', '');
      const { data, error } = await unlinked.select('id').maybeSingle();
      if (error) throw error;
      saved = data ? code : (await currentProfile(req, db))?.referred_by_agent_code ?? null;
    }
    if (saved?.toUpperCase() !== code) return failure('Bạn đã có môi giới hỗ trợ. Vui lòng tải lại trang.', 409);
    return NextResponse.json({ success: true, data: { agentCode: code, agentName: agent.fullName } });
  } catch {
    return failure('Không lưu được liên kết. Kiểm tra kết nối và cấu hình Supabase.', 503);
  }
}
