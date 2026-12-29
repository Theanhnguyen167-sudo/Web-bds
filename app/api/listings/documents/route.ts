import { z } from 'zod';
import { apiError, apiSuccess } from '@/lib/api-utils';
import { requireAccount } from '@/lib/firebase/server';

const bucket = 'private-listing-documents';
const documentTypes = new Map([
  ['image/jpeg', [255,216,255]], ['image/png',[137,80,78,71,13,10,26,10]],
  ['image/webp',[82,73,70,70]],
]);

export async function POST(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    const {account,db} = session;
    if (account.role !== 'admin' && account.businessRole !== 'owner' && account.verification_status !== 'verified') {
      return apiError('Tài khoản chưa có quyền gửi hồ sơ.', 'FORBIDDEN', 403);
    }
    const type = req.headers.get('content-type') || '';
    const signature = documentTypes.get(type);
    if (!signature) return apiError('Hãy chọn ảnh JPG, PNG hoặc WebP.', 'UNSUPPORTED', 415);
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (!bytes.length || bytes.length > 3500000 || !signature.every((value,i) => bytes[i] === value)
      || (type === 'image/webp' && String.fromCharCode(...bytes.slice(8,12)) !== 'WEBP')) {
      return apiError('Ảnh không hợp lệ hoặc vượt 3,5 MB.', 'INVALID', 422);
    }
    const key = account.id + '/' + crypto.randomUUID();
    const { error } = await db.storage.from(bucket).upload(key,bytes,{ contentType:type, upsert:false });
    if (error) throw error;
    return apiSuccess({key},201);
  } catch {
    return apiError('Chưa lưu được giấy tờ. Hồ sơ chưa gửi.', 'UPLOAD_FAILED', 503);
  }
}

export async function GET(req: Request) {
  try {
    const session = await requireAccount(req);
    if (session.response) return session.response;
    if (session.account.role !== 'admin') return apiError('Cần quyền duyệt.', 'FORBIDDEN', 403);
    const input = z.string().uuid().safeParse(new URL(req.url).searchParams.get('listingId'));
    if (!input.success) return apiError('Mã căn không hợp lệ.', 'INVALID', 422);
    const { data, error } = await session.db.from('listings')
      .select('user_id,private_documents,survey_date,survey_time_slot').eq('id',input.data).maybeSingle();
    if (error) throw error;
    if (!data) return apiError('Chưa tìm thấy hồ sơ.', 'NOT_FOUND', 404);
    const keys: string[] = data.private_documents || [];
    if (keys.some(k => !k.startsWith(data.user_id + '/') || !z.string().uuid().safeParse(k.split('/')[1]).success || k.split('/').length !== 2)) throw new Error();
    const signed = keys.length ? await session.db.storage.from(bucket).createSignedUrls(keys,120) : null;
    if (signed?.error || signed?.data?.some(file => !file.signedUrl)) throw new Error();
    return apiSuccess({urls:signed?.data?.map(file => file.signedUrl) || [],date:data.survey_date,time:data.survey_time_slot});
  } catch {
    return apiError('Chưa tải được hồ sơ riêng.', 'UNAVAILABLE', 503);
  }
}
