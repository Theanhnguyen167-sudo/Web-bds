import { createClient } from '@/lib/supabase/client';
import { auth } from '@/lib/firebase/config';

export async function referralHeaders() {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  await auth.authStateReady();
  if (auth.currentUser) {
    headers.set('Authorization', 'Bearer ' + await auth.currentUser.getIdToken());
    headers.set('X-Auth-Provider', 'firebase');
  } else {
    const { data } = await createClient().auth.getSession();
    if (data.session) headers.set('Authorization', 'Bearer ' + data.session.access_token);
  }
  return headers;
}
