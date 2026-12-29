import { z } from 'zod';
import { apiError, apiSuccess, checkRateLimit } from '@/lib/api-utils';
import { serverDatabase, verifiedIdentity } from '@/lib/firebase/server';

const profileInput = z.object({
  role: z.enum(['buyer', 'owner', 'agent']).default('buyer'),
  phone: z.string().trim().max(24).optional(),
  full_name: z.string().trim().max(120).optional(),
}).strict();

async function profile(req: Request, create: boolean) {
  try {
    const identity = await verifiedIdentity(req);
    if (!identity || (!identity.email && !identity.phone_number)) return apiError('Vui lòng đăng nhập bằng Firebase.', 'UNAUTHORIZED', 401);
    if (!checkRateLimit('profile:' + identity.uid, 30, 60000).allowed) {
      return apiError('Vui lòng thử lại sau.', 'RATE_LIMIT', 429);
    }
    const input = profileInput.safeParse(create ? await req.json().catch(() => null) : {});
    if (!input.success) return apiError('Thông tin tài khoản không hợp lệ.', 'INVALID_PROFILE', 422);
    const db = serverDatabase();
    const lookup = () => db.from('users').select('*').eq('firebase_uid', identity.uid).maybeSingle();
    const found = await lookup();
    if (found.error) throw found.error;
    let row = found.data;
    if (!row && create) {
      if (identity.email && identity.email_verified !== true && identity.firebase.sign_in_provider !== 'password') return apiError('Hãy xác minh địa chỉ email.', 'VERIFY_EMAIL', 403);
      const { full_name, phone, role } = input.data;
      const result = await db.from('users').insert({
        firebase_uid: identity.uid,
        email: identity.email?.toLowerCase() ?? encodeURIComponent(identity.uid) + '@phone.invalid',
        full_name: full_name || identity.name || identity.email?.split('@')[0] || 'Thành viên',
        phone: phone || identity.phone_number || null,
        avatar_url: identity.picture || null,
        role: 'user',
        notification_preferences: { business_role: role },
      }).select('*').single();
      if (result.error?.code === '23505') {
        row = (await lookup()).data;
        if (!row) return apiError('Email đã có hồ sơ. Cần xác minh để liên kết tài khoản cũ.', 'LINK_REQUIRED', 409);
      } else if (result.error) throw result.error;
      else row = result.data;
    }
    if (!row) return apiError('Chưa có hồ sơ.', 'NOT_FOUND', 404);
    if (row.is_blocked || row.notification_preferences?.blocked === true) return apiError('Tài khoản bị khóa.', 'BLOCKED', 403);
    const role = row.role === 'user' ? row.notification_preferences?.business_role : row.role;
    const businessRole = row.role === 'admin' ? 'admin'
      : ['owner','buyer','agent','broker','agency','tpkd'].includes(role) ? role : 'buyer';
    return apiSuccess({
      id: row.id, email: row.email?.endsWith('@phone.invalid') ? '' : row.email, full_name: row.full_name, avatar_url: row.avatar_url,
      phone: row.phone, businessRole, role: row.role, verification_status: row.verification_status,
      agent_code: row.agent_code, owner_code: row.owner_code, referred_by_agent_code: row.referred_by_agent_code,
      package: row.package, package_expires_at: row.package_expires_at,
    });
  } catch {
    return apiError('Không kết nối được hồ sơ Supabase. Vui lòng thử lại.', 'PROFILE_UNAVAILABLE', 503);
  }
}

export const POST = (req: Request) => profile(req, true);
export const GET = (req: Request) => profile(req, false);
