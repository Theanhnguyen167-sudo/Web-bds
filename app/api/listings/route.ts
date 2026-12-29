import { z } from 'zod';
import { apiSuccess, apiError, checkRateLimit } from '@/lib/api-utils';
import { serverDatabase, requireAccount } from '@/lib/firebase/server';
import { listingFields, submissionInput, moderation } from '@/lib/services/listing-input';
import { parseLocationCoordinates } from '@/lib/utils';

const filters = z.object({
  status: z.enum(['active','pending','hidden','rejected','all','sold','expired']).default('active'),
  author: z.literal('me').optional(),
  code: z.string().trim().max(32).regex(/^BDS-?\d+$/i).optional(),
  q: z.string().trim().max(160).optional(),
});

export async function GET(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
    if (!checkRateLimit('listings:' + ip, 180, 60000).allowed) return apiError('Vui lòng thử lại sau.', 'LIMIT', 429);
    const parsed = filters.safeParse(Object.fromEntries(new URL(req.url).searchParams));
    if (!parsed.success) return apiError('Bộ lọc không hợp lệ.', 'FILTER', 400);
    const {status, author, code, q} = parsed.data;
    let owner: string | undefined;
    if (author || status !== 'active') {
      const session = await requireAccount(req);
      if (session.response) return session.response;
      if (author) owner = session.account.id;
      else if (session.account.role !== 'admin') return apiError('Cần quyền quản trị.', 'FORBIDDEN', 403);
    }
    const publicFields = 'id,title,description,price,area,address,district,ward,property_type,images,status,created_at,user_id,listing_code,geom,author_name,author_phone,show_phone,bedrooms,bathrooms,floors,direction,legal_status,is_featured';
    const listings = serverDatabase().from('listings');
    let query = (status === 'active' && !owner ? listings.select(publicFields) : listings.select('*')).order('created_at', { ascending: false });
    if (owner) query = query.eq('user_id', owner);
    if (status !== 'all') query = query.eq('status', status);
    if (code) query = query.eq('listing_code', code.toUpperCase());
    if (q) query = /^BDS-\d+$/i.test(q) ? query.eq('listing_code', q.toUpperCase()) : query.ilike('title', '%' + q + '%');
    const {data, error} = await query;
    if (error) throw error;
    return apiSuccess(data.map(row => {
      const coords = parseLocationCoordinates(row.geom, row.district);
      const { private_documents, submission_id, ...fields } = row;
      return { ...fields, ...coords, author_phone: row.show_phone === false ? null : row.author_phone };
    }));
  } catch {
    return apiError('Không thể tải danh sách từ Supabase.', 'UNAVAILABLE', 503);
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { account, db } = session;
    if (!['owner','admin'].includes(account.businessRole) && !(['broker','agent','agency'].includes(account.businessRole) && account.verification_status === 'verified')) {
      return apiError('Tài khoản chưa có quyền gửi bán.', 'FORBIDDEN', 403);
    }
    if (!checkRateLimit('submit:' + account.id, 15, 60000).allowed) return apiError('Vui lòng thử lại sau.', 'LIMIT', 429);
    const parsed = submissionInput.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return apiError('Kiểm tra thông tin căn và hình ảnh.', 'INVALID_LISTING', 422);
    const {submission_id, private_documents, survey_date, survey_time_slot, ...values} = parsed.data;
    if (private_documents.some(key => !key.startsWith(account.id + '/') || !z.string().uuid().safeParse(key.slice(account.id.length + 1)).success)) {
      return apiError('Giấy tờ không thuộc tài khoản.', 'FORBIDDEN', 403);
    }
    const imageSize = values.images.reduce((sum, url) => sum + url.length, 0);
    if (imageSize > 12500000) return apiError('Tổng dung lượng ảnh quá lớn. Hãy giảm số ảnh.', 'TOO_LARGE', 413);
    const payload = { ...listingFields(values), submission_id, private_documents, survey_date, survey_time_slot, user_id: account.id, status: 'pending', is_featured: false };
    const {data, error} = await db.from('listings').insert(payload).select('*').single();
    if (error?.code === '23505') {
      const retry = await db.from('listings').select('*').eq('user_id',account.id).eq('submission_id',submission_id).maybeSingle();
      if (retry.data) return apiSuccess(retry.data);
      return apiError('Hồ sơ trùng, vui lòng kiểm tra lại.', 'CONFLICT', 409);
    }
    if (error || !data?.id) throw error;
    return apiSuccess(data, 201);
  } catch {
    return apiError('Chưa lưu được hồ sơ. Vui lòng thử lại.', 'UNAVAILABLE', 503);
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    if (session.account.role !== 'admin') return apiError('Cần quyền quản trị.', 'FORBIDDEN', 403);
    const parsed = moderation.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return apiError('Trạng thái không hợp lệ.', 'INVALID', 422);
    const { id, status, rejectionReason, rejection_reason } = parsed.data;
    const reason = rejectionReason || rejection_reason;
    if (status === 'rejected' && !reason) return apiError('Thiếu lý do từ chối.', 'INVALID', 422);
    const prior = status === 'active' ? ['pending','hidden'] : status === 'hidden' ? ['active'] : ['pending'];
    const { data, error } = await session.db.from('listings')
      .update({ status, rejection_reason: status === 'rejected' ? reason : null, updated_at: new Date().toISOString() })
      .eq('id', id).in('status', prior).select('*').maybeSingle();
    if (error) throw error;
    if (!data) return apiError('Trạng thái đã đổi. Hãy tải lại.', 'CONFLICT', 409);
    return apiSuccess(data);
  } catch {
    return apiError('Chưa lưu được trạng thái duyệt.', 'UNAVAILABLE', 503);
  }
}
