import { z } from 'zod';
import { requireAccount } from '@/lib/firebase/server';
import { apiSuccess, apiError } from '@/lib/api-utils';

async function saved(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { account, db } = session;
    const records = () => db.from('saved_listings');
    if (req.method === 'GET') {
      const { data, error } = await records().select('listing_id').eq('user_id', account.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return apiSuccess(data.map(row => row.listing_id));
    }
    const input = z.object({ listingId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
    if (!input.success) return apiError('Mã căn không hợp lệ.', 'INVALID', 422);
    const keys = { user_id: account.id, listing_id: input.data.listingId };
    if (req.method === 'DELETE') {
      const { error } = await records().delete().match(keys);
      if (error) throw error;
    } else {
      const listing = await db.from('listings').select('id').eq('id', keys.listing_id).eq('status', 'active').maybeSingle();
      if (listing.error) throw listing.error;
      if (!listing.data) return apiError('Tin chưa được công bố.', 'NOT_FOUND', 404);
      const { error } = await records().upsert(keys, { onConflict: 'user_id,listing_id', ignoreDuplicates: true });
      if (error) throw error;
    }
    return apiSuccess({ listingId: keys.listing_id, saved: req.method === 'POST' });
  } catch {
    return apiError('Chưa kết nối được Giỏ nhà.', 'UNAVAILABLE', 503);
  }
}

export const GET = saved;
export const POST = saved;
export const DELETE = saved;
