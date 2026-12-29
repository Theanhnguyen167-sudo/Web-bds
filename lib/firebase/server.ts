import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createClient } from '@supabase/supabase-js';
import { apiError, checkRateLimit } from '@/lib/api-utils';

export function serverDatabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || !/^(sb_secret_|eyJ)/.test(key)) throw new Error('Supabase chưa cấu hình khóa máy chủ');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function verifiedIdentity(req: Request) {
  const bearer = req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!bearer) return null;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('Thiếu cấu hình Firebase');
  const app = getApps().find(item => item.name === 'realty-server')
    ?? initializeApp({ projectId }, 'realty-server');
  try {
    return await getAuth(app).verifyIdToken(bearer);
  } catch {
    return null;
  }
}

export async function requireAccount(req: Request) {
  const token = await verifiedIdentity(req);
  if (!token || !token.email && !token.phone_number) return { response: apiError('Vui lòng đăng nhập lại.', 'UNAUTHORIZED', 401) };
  const db = serverDatabase();
  const { data, error } = await db.from('users')
    .select('*')
    .eq('firebase_uid', token.uid).maybeSingle();
  if (error) return { response: apiError('Không tải được tài khoản.', 'DB_ERROR', 503) };
  if (!data || data.is_blocked || data.notification_preferences?.blocked === true) {
    return { response: apiError('Tài khoản chưa liên kết hoặc bị khóa.', 'FORBIDDEN', 403) };
  }
  if (!checkRateLimit('account:' + data.id, 120, 60000).allowed) {
    return { response: apiError('Vui lòng thử lại sau.', 'RATE_LIMIT', 429) };
  }
  const requested = data.notification_preferences?.business_role;
  const businessRole = data.role === 'user' ? (['buyer','agent','owner'].includes(requested) ? requested : 'buyer') : data.role;
  return { db, account: { ...data, businessRole } };
}
