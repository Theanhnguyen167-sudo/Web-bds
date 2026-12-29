import { z } from 'zod';
import { requireAccount } from '@/lib/firebase/server';
import { apiError, apiSuccess } from '@/lib/api-utils';
import { listingFields, listingInput } from '@/lib/services/listing-input';
import { getListingBySlugOrIdServer, mapSupabaseListingToItem } from '@/lib/services/listing-lookup';

type Context = { params: { id: string } };

export async function GET(req: Request, {params}: Context) {
  try {
    if (req.headers.has('authorization') && z.string().uuid().safeParse(params.id).success) {
      const session = await requireAccount(req);
      if (session.response) return session.response;
      const query = session.db.from('listings').select('*').eq('id', params.id);
      if (session.account.role !== 'admin') query.eq('user_id',session.account.id);
      const { data,error } = await query.maybeSingle();
      if (error) throw error;
      if (data) return apiSuccess(mapSupabaseListingToItem(data));
    }
    const listing = await getListingBySlugOrIdServer(params.id);
    if (listing?.status === 'active') return apiSuccess(listing);
    return apiError('Tin không còn hiển thị.', 'NOT_FOUND', 404);
  } catch {
    return apiError('Không tải được tin.', 'UNAVAILABLE', 503);
  }
}

async function modify(req: Request, {params}: Context) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const {account, db} = session;
    if (!z.string().uuid().safeParse(params.id).success) return apiError('Sai mã tin.', 'INVALID', 400);
    const isAdmin = account.role === 'admin';
    if (req.method === 'DELETE' && !isAdmin && !['owner','agent','broker','agency'].includes(account.businessRole)) return apiError('Không được xóa tin.', 'FORBIDDEN', 403);
    const change = listingInput.partial().safeParse(req.method === 'DELETE' ? {} : await req.json().catch(() => null));
    if (!change.success || (req.method === 'PATCH' && !Object.keys(change.data).length)) {
      return apiError('Thiếu thông tin cần sửa.', 'INVALID', 422);
    }
    if (req.method === 'PATCH' && ((change.data.price === undefined) !== (change.data.area === undefined))) {
      return apiError('Khi sửa giá hoặc diện tích, hãy gửi đủ cả hai giá trị.', 'INVALID', 422);
    }
    const mutation = req.method === 'DELETE' ? db.from('listings').delete()
      : db.from('listings').update({
        ...listingFields(change.data),
        ...(!isAdmin ? { status: 'pending', rejection_reason: null } : {}),
        updated_at: new Date().toISOString(),
      });
    let query = mutation.eq('id',params.id);
    if (!isAdmin) query = query.eq('user_id',account.id).in('status',['active','pending','rejected','hidden']);
    const { data, error } = await query.select('*').maybeSingle();
    if (error) throw error;
    if (!data) return apiError('Không tìm thấy tin trong phạm vi của bạn.', 'NOT_FOUND', 404);
    return apiSuccess(data);
  } catch {
    return apiError('Thao tác chưa được lưu.', 'UNAVAILABLE', 503);
  }
}

export const PATCH = modify;
export const DELETE = modify;
