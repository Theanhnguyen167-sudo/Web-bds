import { serverDatabase } from '@/lib/firebase/server';
import { BuyerRequest, CreateBuyerRequestDTO, BuyerRequestStatus } from '@/types/buyer-request';

export async function createBuyerRequestRecord(
  dto: CreateBuyerRequestDTO,
  user: { id: string; email?: string; name?: string; phone?: string }
): Promise<BuyerRequest> {
  const code = 'HR-REQ-' + new Date().getFullYear() + '-' + crypto.randomUUID().slice(0,8).toUpperCase();
  const id = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newRequest: BuyerRequest = {
    id,
    code,
    user_id: user.id,
    purpose: dto.purpose || 'living',
    property_types: dto.property_types && dto.property_types.length > 0 ? dto.property_types : ['house'],
    target_districts: dto.target_districts && dto.target_districts.length > 0 ? dto.target_districts : ['Hà Nội'],
    budget_min: Number(dto.budget_min) || 0,
    budget_max: Number(dto.budget_max) || 0,
    min_area: dto.min_area ? Number(dto.min_area) : undefined,
    min_bedrooms: dto.min_bedrooms ? Number(dto.min_bedrooms) : undefined,
    preferred_directions: dto.preferred_directions,
    car_access: Boolean(dto.car_access),
    urgency: dto.urgency || 'within_1_month',
    support_type: dto.support_type || 'connect_ctv',
    referral_code: dto.referral_code?.trim() || undefined,
    needs_loan_support: Boolean(dto.needs_loan_support),
    notes: dto.notes?.trim() || undefined,
    contact_name: dto.contact_name.trim(),
    contact_phone: dto.contact_phone.trim(),
    contact_email: dto.contact_email?.trim() || user.email || undefined,
    preferred_contact_time: dto.preferred_contact_time || 'Bất kỳ lúc nào',
    status: 'pending',
    created_at: now,
    updated_at: now,
  };

  const { error } = await serverDatabase().from('buyer_requests').insert(newRequest);
  if (error) throw new Error('Chưa lưu được yêu cầu mua. Vui lòng thử lại.');
  return newRequest;
}

/**
 * Lấy Danh Sách Yêu Cầu Tìm Mua BĐS (Phân Quyền Chặt Chẽ)
 */
export async function getBuyerRequestsRecord(options: {
  userId: string;
  isAdminOrOperator: boolean;
  status?: string;
}): Promise<BuyerRequest[]> {
  const { userId, isAdminOrOperator, status } = options;

  let query = serverDatabase().from('buyer_requests').select('*').order('created_at', {ascending:false});
  if (!isAdminOrOperator) query = query.eq('user_id',userId);
  if (status && status !== 'all') query = query.eq('status',status);
  const {data, error} = await query;
  if (error) throw new Error('Không tải được nhu cầu mua.');
  const allRequests: BuyerRequest[] = data;
  let result = allRequests;
  if (!isAdminOrOperator) {
    // Người mua CHỈ được xem yêu cầu của chính mình
    result = result.filter((r) => r.user_id === userId);
  }

  if (status && status !== 'all') {
    result = result.filter((r) => r.status === status);
  }

  // Sắp xếp mới nhất lên đầu
  result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  // 4. Bảo mật thông tin liên hệ: Nếu không phải Admin/Operator và cũng không phải chủ sở hữu yêu cầu, giấu SĐT & Email
  return result.map((r) => {
    if (isAdminOrOperator || r.user_id === userId) {
      return r;
    }
    return {
      ...r,
      contact_phone: '***',
      contact_email: '***',
    };
  });
}

/**
 * Cập nhật Trạng Thái Yêu Cầu Tìm Mua (Dành cho Quản trị viên / CTV tiếp nhận)
 */
export async function updateBuyerRequestStatus(
  idOrCode: string,
  newStatus: BuyerRequestStatus,
  operatorUser: { id: string; role?: string }
): Promise<BuyerRequest | null> {
  const now = new Date().toISOString();

  const key = 'id';
  const {data, error} = await serverDatabase().from('buyer_requests')
    .update({status:newStatus, ...(newStatus === 'cancelled' ? {} : {assigned_agent_id:operatorUser.id}), updated_at:now})
    .eq(key, idOrCode).select('*').maybeSingle();
  if (error) throw new Error('Chưa lưu được trạng thái nhu cầu.');
  return data;
}
