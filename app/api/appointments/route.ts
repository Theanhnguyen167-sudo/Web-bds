import { z } from 'zod';
import { requireAccount, serverDatabase } from '@/lib/firebase/server';
import { apiError, apiSuccess, checkRateLimit } from '@/lib/api-utils';

const day = z.string().date();
const id = z.string().uuid();
const booking = z.object({
  listingId: id, appointmentDate: day,
  timeSlot: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  buyerName: z.string().trim().min(2).max(120),
  buyerPhone: z.string().trim().transform(v => v.replace(/[ .-]/g, '')).pipe(z.string().regex(/^(0|\+84)[35789]\d{8}$/)),
  purpose: z.enum(['buy','invest','rent','check']).default('buy'),
  note: z.string().trim().max(500).optional(),
  requestId: id,
});
const change = z.object({ id, status: z.enum(['confirmed','cancelled']) });
const unavailable = () => apiError('Không kết nối được lịch xem. Vui lòng thử lại.', 'UNAVAILABLE', 503);
const limited = (req: Request) => !checkRateLimit('visits:' + (req.headers.get('x-forwarded-for')?.split(',')[0] || 'local'), 90, 60000).allowed;

export async function GET(req: Request) {
  try {
    const params = new URL(req.url).searchParams;
    if (params.has('listingId')) {
      if (limited(req)) return apiError('Vui lòng thử lại sau.', 'LIMIT', 429);
      const filter = z.object({ listingId: id, date: day }).safeParse(Object.fromEntries(params));
      if (!filter.success) return apiError('Ngày hoặc căn chưa hợp lệ.', 'INVALID', 422);
      const { data, error } = await serverDatabase().from('appointments').select('time_slot')
        .eq('listing_id', filter.data.listingId).eq('appointment_date', filter.data.date)
        .in('status', ['pending','confirmed']);
      if (error) throw error;
      return apiSuccess(data.map(item => item.time_slot));
    }
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { account, db } = session;
    const {data, error} = await db.from('appointments')
      .select('id,listing_id,seller_id,buyer_id,buyer_name,buyer_phone,appointment_date,time_slot,note,purpose,status,created_at,broker_referral_code,listings(title,listing_code)')
      .or('seller_id.eq.' + account.id + ',buyer_id.eq.' + account.id)
      .order('created_at',{ ascending:false });
    if (error) throw error;
    return apiSuccess(data.map(row => {
      const listing = Array.isArray(row.listings) ? row.listings[0] : row.listings;
      return {
        id: row.id, sellerId: row.seller_id, buyerId: row.buyer_id, listingId: row.listing_id,
        listingTitle: listing?.title, listingCode: listing?.listing_code, buyerName: row.buyer_name,
        buyerPhone: row.buyer_phone, purpose: row.purpose, note: row.note, createdAt: row.created_at,
        time: row.time_slot, status: row.status, brokerReferralCode: row.broker_referral_code,
        date: new Date(row.appointment_date + 'T12:00:00+07:00').toLocaleDateString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh', weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
        }),
      };
    }));
  } catch { return unavailable(); }
}

export async function POST(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const { account, db } = session;
    if (!checkRateLimit('book:' + account.id, 10, 60000).allowed) return apiError('Bạn đặt lịch quá nhanh. Vui lòng thử lại sau.', 'LIMIT', 429);
    const parsed = booking.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return apiError('Kiểm tra căn, ngày, giờ và số điện thoại.', 'INVALID', 422);
    const input = parsed.data;
    const key = account.id + ':' + input.requestId;
    const existing = () => db.from('appointments').select('id,status').eq('buyer_id', account.id)
      .eq('idempotency_key',key).eq('listing_id',input.listingId).eq('appointment_date',input.appointmentDate)
      .eq('time_slot',input.timeSlot).maybeSingle();
    const prior = await existing();
    if (prior.error) throw prior.error;
    if (prior.data?.status === 'cancelled') return apiError('Lịch cũ đã hủy. Vui lòng mở lại biểu mẫu.', 'CANCELLED', 409);
    if (prior.data) return apiSuccess(prior.data);
    const instant = Date.parse(input.appointmentDate + 'T' + input.timeSlot + ':00+07:00');
    if (!Number.isFinite(instant) || instant <= Date.now() || instant > Date.now() + 366 * 86400000) return apiError('Chọn thời gian trong tương lai.', 'PAST', 422);
    const { data: listing, error } = await db.from('listings').select('id,user_id,status')
      .eq('id', input.listingId).eq('status','active').maybeSingle();
    if (error) throw error;
    if (!listing?.user_id) return apiError('Căn chưa sẵn sàng cho lịch xem.', 'NOT_AVAILABLE', 404);
    if (listing.user_id === account.id) return apiError('Bạn đang xem căn của chính mình.', 'OWN_LISTING', 403);
    const result = await db.from('appointments').insert({
      listing_id: listing.id, seller_id: listing.user_id, buyer_id: account.id, buyer_name: input.buyerName,
      buyer_phone: input.buyerPhone, buyer_email: account.email, appointment_date: input.appointmentDate,
      time_slot: input.timeSlot, purpose: input.purpose, note: input.note || null,
      broker_referral_code: account.referred_by_agent_code || null, status: 'pending', idempotency_key: key,
    }).select('id,status').single();
    if (result.error?.code === '23505') {
      const retry = await existing();
      if (retry.error) throw retry.error;
      if (retry.data && retry.data.status !== 'cancelled') return apiSuccess(retry.data);
      return apiError('Khung giờ này đã có khách đặt. Vui lòng chọn giờ khác.', 'TAKEN', 409);
    }
    if (result.error || !result.data?.id) throw result.error;
    return apiSuccess(result.data, 201);
  } catch { return unavailable(); }
}

export async function PATCH(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const input = change.safeParse(await req.json().catch(() => null));
    if (!input.success) return apiError('Trạng thái lịch không hợp lệ.', 'INVALID', 422);
    const { db, account } = session;
    const { status, id } = input.data;
    const query = db.from('appointments').update({status, ...(status === 'cancelled' ? {cancelled_by: account.id} : {}), updated_at: new Date().toISOString()}).eq('id',id);
    if (status === 'confirmed') query.eq('seller_id', account.id).eq('status','pending');
    else query.or('seller_id.eq.' + account.id + ',buyer_id.eq.' + account.id).in('status',['confirmed','pending']);
    const { data,error } = await query.select('id,status').maybeSingle();
    if (error) throw error;
    if (!data) return apiError('Lịch đã đổi hoặc bạn không có quyền.', 'CONFLICT', 409);
    return apiSuccess(data);
  } catch { return unavailable(); }
}
