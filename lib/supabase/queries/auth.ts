import { createClient } from '@/lib/supabase/client';

export async function signUpWithEmail(
  email: string,
  password: string,
  fullName: string,
  role: string = 'buyer',
  phone?: string,
  extraMetadata?: Record<string, any>
) {
  try {
    const supabase = createClient();
    return await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          phone: phone || '',
          ...extraMetadata,
        },
      },
    });

  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function signInWithEmail(email: string, password: string) {
  try {
    const supabase = createClient();
    return await supabase.auth.signInWithPassword({ email, password });
  } catch (err: any) {
    return { data: null, error: err };
  }
}

export async function signInWithGoogle() {
  const supabase = createClient();
  const origin = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
  const res = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback`,
    }
  });

  if (res.data?.url && typeof window !== 'undefined') {
    window.location.href = res.data.url;
  }

  return res;
}

export async function signInWithFacebook() {
  const supabase = createClient();
  const origin = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
  return supabase.auth.signInWithOAuth({
    provider: 'facebook',
    options: { redirectTo: `${origin}/auth/callback` }
  });
}

export async function signInWithApple() {
  const supabase = createClient();
  const origin = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
  return supabase.auth.signInWithOAuth({
    provider: 'apple',
    options: { redirectTo: `${origin}/auth/callback` }
  });
}

export async function signOut() {
  const supabase = createClient();
  return supabase.auth.signOut();
}
