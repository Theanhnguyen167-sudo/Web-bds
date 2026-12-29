import { createClient } from '@supabase/supabase-js';
import { mockListings, ListingItem } from '@/lib/mock-data';
import { parseLocationCoordinates } from '@/lib/utils';
import { findListingBySlug } from '@/lib/listing-slug';
import { normalizeListingImages } from '@/lib/listing-images';

/**
 * Tạo Supabase Client an toàn cho Server-side queries
 * Chỉ sử dụng Anon Key hoặc Service Role Key trên Server, không rò rỉ ra Client
 */
function getServerSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://xdqfxsszpglbgvpcqfss.supabase.co';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY !== 'your-supabase-service-role-key'
      ? process.env.SUPABASE_SERVICE_ROLE_KEY
      : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_hOfzwTGd3VBWbXF1ur0JLw_9lLyM9ju';

  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
  });
}

/**
 * Chuyển đổi bản ghi Supabase listings sang kiểu chuẩn ListingItem
 */
export function mapSupabaseListingToItem(row: any): ListingItem {
  const coords = parseLocationCoordinates(row.geom || row.location, row.district);
  const lat = typeof row.lat === 'number' && !isNaN(row.lat) && row.lat !== 0 ? row.lat : coords.lat;
  const lng = typeof row.lng === 'number' && !isNaN(row.lng) && row.lng !== 0 ? row.lng : coords.lng;

  const area = Number(row.area) || 0;
  const price = Number(row.price) || 0;
  const pricePerM2 = row.price_per_m2 || Math.round(price / (area || 1));

  // Chuẩn hóa images an toàn từ dữ liệu gốc, không tự động gán ảnh nhà mẫu villa nếu không có ảnh
  const images: string[] = normalizeListingImages(row.images);

  const rawTitle = row.title?.trim() || 'Bất động sản';

  const autoDescription = row.description?.trim() || '';

  const purpose: 'sale' | 'rent' =
    row.listing_type === 'rent' ||
    row.purpose === 'rent' ||
    row.title?.toLowerCase().includes('cho thuê') ||
    row.title?.toLowerCase().includes('thuê')
      ? 'rent'
      : 'sale';

  return {
    id: row.id,
    ownerId: row.user_id, rejectionReason: row.rejection_reason,
    title: row.title || 'Bất động sản Hà Nội',
    price,
    pricePerM2,
    area,
    floors: row.floors ?? 0,
    bedrooms: row.bedrooms ?? 0,
    bathrooms: row.bathrooms ?? 0,
    address: row.address || row.district || 'Hà Nội',
    district: row.district || '',
    ward: row.ward || '',
    lat,
    lng,
    type: row.property_type || 'house',
    propertyType: row.property_type || 'house',
    images,
    status: row.status || 'active',
    isFeatured: row.is_featured || false,
    views: row.views ?? row.views_count ?? 0,
    createdAt: row.created_at ? row.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
    updatedAt: row.updated_at ? row.updated_at.split('T')[0] : undefined,
    planningZone: row.planning_zone || row.planning_zone_code || 'Đất ở đô thị',
    planningYear: row.planning_year || 2030,
    legalStatus: row.legal_status || 'Chưa cập nhật',
    direction: row.direction || 'Chưa cập nhật',
    description: autoDescription,
    purpose,
    code: row.listing_code, listing_code: row.listing_code,
    propertyCode: row.listing_code || row.property_code || `BDS-${row.id.toString().slice(0, 5).toUpperCase()}`,
    verificationStatus: row.verification_status || (row.is_verified ? 'verified' : undefined),
    userId: row.user_id,
    authorName: row.users?.full_name || row.author_name || undefined,
    authorPhone: row.show_phone === false ? undefined : row.author_phone || undefined,
    authorEmail: undefined,
    authorAvatar: row.users?.avatar_url || row.author_avatar || undefined,
    users: undefined,
  };
}

/**
 * Tra cứu danh sách listing từ Supabase trên Server
 */
export async function getActiveListingsFromSupabase(): Promise<ListingItem[]> {
  try {
    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !data) {
      // Fallback query không join nếu foreign key users lỗi
      const { data: fallbackData } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(100);

      return (fallbackData || []).map(mapSupabaseListingToItem);
    }

    return (data || []).map(mapSupabaseListingToItem);
  } catch (err) {
    console.warn('Lỗi khi fetch active listings từ Supabase:', err);
    return [];
  }
}

/**
 * Tra cứu Bất Động Sản thống nhất bằng ID hoặc Slug trên Server
 * Ưu tiên:
 * 1. Database Supabase (ID trực tiếp nếu là UUID)
 * 2. Tra cứu bằng slug trong tập hợp listings từ Supabase
 * 3. Fallback mockListings (phục vụ môi trường phát triển / tin mẫu 1-9)
 */
export async function getListingBySlugOrIdServer(
  slugOrId: string,
  options?: {
    propertyType?: string;
    district?: string;
    transactionType?: 'mua-ban' | 'cho-thue';
  }
): Promise<ListingItem | null> {
  if (!slugOrId) return null;
  const cleanKey = slugOrId.trim();

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanKey);

  // 1. Nếu là UUID hợp lệ, truy vấn trực tiếp bảng listings của Supabase
  if (isUuid) {
    try {
      const supabase = getServerSupabase();
      const { data: row } = await supabase
        .from('listings')
        .select('*')
        .eq('id', cleanKey)
        .eq('status', 'active')
        .maybeSingle();

      if (row) {
        return mapSupabaseListingToItem(row);
      }
    } catch (err) {
      console.warn('Lỗi query listing theo UUID:', err);
    }
  }

  // 2. Tải danh sách active listings từ Supabase để đối chiếu slug
  const dbListings = await getActiveListingsFromSupabase();

  if (dbListings.length > 0) {
    // A. Kiểm tra theo ID
    const foundById = dbListings.find((l) => l.id === cleanKey);
    if (foundById) return foundById;

    // B. Kiểm tra theo Slug
    const foundBySlug = findListingBySlug(
      cleanKey,
      options?.propertyType,
      options?.district,
      dbListings,
      options?.transactionType
    );
    if (foundBySlug) return foundBySlug;
  }

  if (process.env.NEXT_PUBLIC_DEMO_LISTINGS !== 'true') return null;
  // 3. Fallback: Kiểm tra trong mockListings
  const mockFoundById = mockListings.find((m) => m.id === cleanKey);
  if (mockFoundById) return mockFoundById;

  const mockFoundBySlug = findListingBySlug(
    cleanKey,
    options?.propertyType,
    options?.district,
    mockListings,
    options?.transactionType
  );
  if (mockFoundBySlug) return mockFoundBySlug;

  return null;
}

