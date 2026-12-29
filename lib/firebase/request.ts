import type { User } from 'firebase/auth';
import type { UserProfile } from '@/lib/mock-data';
import { auth } from './config';

export async function accountFetch(url: string, init: RequestInit = {}) {
  await auth.authStateReady();
  const current = auth.currentUser;
  const headers = new Headers(init.headers);
  if (current) headers.set('Authorization', 'Bearer ' + await current.getIdToken());
  return fetch(url, { ...init, headers, cache: 'no-store' });
}

export async function readProfile(user: User, registration?: { role: string; phone?: string; full_name?: string }): Promise<UserProfile> {
  const res = await fetch('/api/sync-user', {
    method: registration ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + await user.getIdToken(), 'Content-Type': 'application/json' },
    body: registration ? JSON.stringify(registration) : undefined,
    cache: 'no-store',
  });
  const json = await res.json();
  if (!res.ok || !json.data?.id) throw new Error(json.error?.message || 'Không tải được hồ sơ đăng nhập.');
  const profile = json.data;
  return {
    id: profile.id, name: profile.full_name, phone: profile.phone || '', email: profile.email,
    role: profile.businessRole, avatar: profile.avatar_url || user.photoURL || '',
    agentCode: profile.agent_code, ownerCode: profile.owner_code, referredByAgentCode: profile.referred_by_agent_code,
    verificationStatus: profile.verification_status || 'pending',
    package: profile.package || 'Free', packageExpiry: profile.package_expires_at || '',
    aiReportsUsed: 0, aiReportsLimit: 0, listingsCount: 0, activeListings: 0,
  };
}
