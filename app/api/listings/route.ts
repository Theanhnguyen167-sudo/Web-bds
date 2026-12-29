import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { parseLocationCoordinates, HANOI_DISTRICT_COORDINATES } from '@/lib/utils';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/api-utils';
import { normalizeListingImages } from '@/lib/listing-images';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://xdqfxsszpglbgvpcqfss.supabase.co';
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY !== 'your-supabase-service-role-key'
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_hOfzwTGd3VBWbXF1ur0JLw_9lLyM9ju';

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});

// GET: Lấy danh sách tin đăng
// query param ?status=all | pending | active
export async function GET(req: Request) {
  try {
    // 3.3. Rate Limiting: 60 requests / minute / IP
    const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
    const rateCheck = checkRateLimit(`listings:${clientIp}`, 60, 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: `Tần suất tìm kiếm quá nhanh. Vui lòng thử lại sau ${rateCheck.retryAfterSec} giây.`,
            code: 'RATE_LIMIT_EXCEEDED',
          },
        },
        { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfterSec) } }
      );
    }
    const { searchParams } = new URL(req.url);
    const status = searchParams.has('code') ? 'active' : searchParams.get('status') || 'all';
    const author = searchParams.get('author');
    const code = searchParams.get('code');

    let query = supabase
      .from('listings')
      .select('*, users!user_id(full_name, avatar_url, phone)')
      .order('created_at', { ascending: false });

    if (code !== null) {
      // Tìm theo mã định danh căn nhà BDS-XXXXX (chỉ hiển thị căn được phép công bố)
      if (!/^BDS-\d{5}$/i.test(code)) return NextResponse.json({ success: true, data: [] });
      query = query.ilike('listing_code', code);
    }

    if (author === 'me') {
      const supabaseServer = createServerSupabaseClient();
      const { data: { user } } = await supabaseServer.auth.getUser();
      if (!user) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
      query = query.eq('user_id', user.id);
      if (status !== 'all') {
        query = query.eq('status', status);
      }
    } else {
      // Nếu truy vấn tin chưa duyệt hoặc xem toàn bộ trạng thái mà không phải tin của mình -> Yêu cầu quyền Admin từ DB
      if (status !== 'active') {
        const supabaseServer = createServerSupabaseClient();
        const { data: { user } } = await supabaseServer.auth.getUser();
        let isAdmin = false;
        if (user) {
          const { data: profile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();
          if (profile?.role === 'admin') {
            isAdmin = true;
          }
        }
        if (!isAdmin) {
          return NextResponse.json(
            { success: false, error: { message: 'Bạn không có quyền truy cập tin đăng chưa duyệt', code: 'FORBIDDEN' } },
            { status: 403 }
          );
        }
        if (status !== 'all') {
          query = query.eq('status', status);
        }
      } else {
        query = query.eq('status', 'active');
      }
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching listings:', error);
      // Fallback: query without users relation if join fails
      const fallbackQuery = supabase
        .from('listings')
        .select('*')
        .order('created_at', { ascending: false });
      if (code) fallbackQuery.ilike('listing_code', code);
      if (status !== 'all') fallbackQuery.eq('status', status);
      const { data: fallbackData } = await fallbackQuery;

      const parsedFallback = (fallbackData || []).map((row: any) => {
        const coords = parseLocationCoordinates(row.location, row.district);
        return {
          ...row,
          lat: coords.lat,
          lng: coords.lng,
        };
      });
      return NextResponse.json({ success: true, data: parsedFallback });
    }

    const parsedData = (data || []).map((row: any) => {
      const coords = parseLocationCoordinates(row.location, row.district);
      return {
        ...row,
        lat: coords.lat,
        lng: coords.lng,
      };
    });

    return NextResponse.json({ success: true, data: parsedData });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST: Tạo tin đăng mới (mặc định status: 'pending' chờ admin duyệt)
export async function POST(req: Request) {
  try {
    const supabaseServer = createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    
    const finalUserId = user.id;

    const body = await req.json();
    const {
      title,
      description,
      property_type,
      price,
      area,
      address,
      district,
      ward,
      lat,
      lng,
      images,
      planning_zone,
      direction,
      legal_status,
      floors,
      bedrooms,
      bathrooms,
    } = body;

    if (!title || !price || !area || !district) {
      return NextResponse.json({ success: false, error: 'Thiếu thông tin bắt buộc' }, { status: 400 });
    }

    const pricePerM2 = Math.round(Number(price) / (Number(area) || 1));
    const numLat = Number(lat);
    const numLng = Number(lng);
    const hasValidCoords = !isNaN(numLat) && !isNaN(numLng) && numLat >= -90 && numLat <= 90 && numLng >= -180 && numLng <= 180 && numLat !== 0 && numLng !== 0;

    const cleanDistrict = district ? district.replace(/^(Quận|Huyện|Thị xã)\s+/i, '').trim() : '';
    const fallbackDistrictCenter = HANOI_DISTRICT_COORDINATES[cleanDistrict] || { lat: 21.0315, lng: 105.7825 };

    const finalLat = hasValidCoords ? numLat : fallbackDistrictCenter.lat;
    const finalLng = hasValidCoords ? numLng : fallbackDistrictCenter.lng;
    const locationWKT = `POINT(${finalLng} ${finalLat})`;

    const payload = {
      user_id: finalUserId,
      title,
      description: description || null,
      property_type: property_type || 'house',
      price: Number(price),
      area: Number(area),
      price_per_m2: pricePerM2,
      address,
      district,
      ward: ward || null,
      location: locationWKT,
      images: normalizeListingImages(images),
      status: 'pending', // Luôn vào hàng đợi kiểm duyệt của Admin
      is_featured: false,
      views: 1,
    };

    let resultData = null;
    try {
      const { data, error } = await (supabase.from('listings') as any)
        .insert(payload)
        .select('*, users!user_id(full_name, avatar_url, phone)')
        .single();

      if (error) {
        console.warn('Lỗi khi tạo tin đăng Supabase (có thể do RLS):', error.message);
        // Trả về data mô phỏng với ID tạm thời nếu RLS chưa mở
        return NextResponse.json({
          success: false,
          code: error.code,
          error: error.message,
          need_policy: error.code === '42501',
          fallback_data: {
            id: 'lst_' + Date.now(),
            ...payload,
            lat: finalLat,
            lng: finalLng,
            created_at: new Date().toISOString(),
          }
        }, { status: error.code === '42501' ? 403 : 500 });
      }
      resultData = {
        ...data,
        lat: finalLat,
        lng: finalLng,
      };
    } catch (insertErr: any) {
      console.error('Insert error:', insertErr);
      return NextResponse.json({ success: false, error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: resultData });
  } catch (err: any) {
    console.error('Exception khi tạo tin:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PATCH: Phê duyệt hoặc Từ chối tin đăng (Dành riêng cho Admin)
export async function PATCH(req: Request) {
  try {
    const supabaseServer = createServerSupabaseClient();
    const { data: { user } } = await supabaseServer.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'Forbidden: Yêu cầu quyền Quản trị viên' }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, rejection_reason, rejectionReason } = body; // status: 'active' | 'rejected' | 'hidden'

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'Thiếu id hoặc status' }, { status: 400 });
    }

    const updatePayload: Record<string, any> = { status };
    if (status === 'active') {
      updatePayload.published_at = new Date().toISOString();
      updatePayload.rejection_reason = null;
    } else if (status === 'rejected') {
      updatePayload.rejection_reason = rejection_reason || rejectionReason || 'Chưa đạt tiêu chuẩn kiểm duyệt';
    }

    const { data, error } = await (supabase.from('listings') as any)
      .update(updatePayload)
      .eq('id', id)
      .select('*, users!user_id(full_name, avatar_url, phone)')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
