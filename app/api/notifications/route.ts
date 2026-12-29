import { z } from 'zod';
import { apiError, apiSuccess } from '@/lib/api-utils';
import { requireAccount } from '@/lib/firebase/server';

const selection = z.object({ids:z.array(z.string().uuid()).min(1).max(100), read:z.boolean().optional()});

async function inbox(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const {db, account} = session;
    const table = () => db.from('notifications');
    if (req.method === 'GET') {
      const {data,error} = await table().select('id,type,title,content,category,listing_id,appointment_id,is_read,created_at')
        .eq('recipient_user_id',account.id).order('created_at',{ascending:false}).limit(100);
      if (error) throw error;
      return apiSuccess(data.map(row => ({
        id:row.id, title:row.title, content:row.content, message:row.content, type:row.type,
        category:row.category === 'appointment' ? 'message' : row.category,
        listingId:row.listing_id, appointmentId:row.appointment_id, recipientUserId:account.id,
        tag:row.appointment_id ? 'Hẹn xem nhà' : 'Tin đăng',
        link:row.appointment_id ? '/dashboard?tab=appointments' : '/dashboard?tab=listings',
        createdAt:row.created_at, timestamp:Date.parse(row.created_at), isRead:row.is_read,
      })));
    }
    const parsed = selection.safeParse(await req.json().catch(() => null));
    if (!parsed.success || (req.method === 'PATCH' && parsed.data.read === undefined)) {
      return apiError('Chọn thông báo cần cập nhật.', 'INVALID', 422);
    }
    const {ids,read} = parsed.data;
    const query = req.method === 'DELETE' ? table().delete() : table().update({is_read:read});
    const {error} = await query.eq('recipient_user_id',account.id).in('id',ids);
    if (error) throw error;
    return apiSuccess({ids});
  } catch {
    return apiError('Chưa đồng bộ được thông báo.', 'UNAVAILABLE', 503);
  }
}
export const GET = inbox;
export const PATCH = inbox;
export const DELETE = inbox;
