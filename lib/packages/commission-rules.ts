/**
 * 💰 HANOI REALTY - CƠ CHẾ BẢNG GIÁ THÀNH VIÊN & PHÂN CHIA HOA HỒNG DOANH THU
 * ==============================================================================
 * Phần II: Bảng giá đăng ký thành viên (CTV, TPKD Started, TPKD Professional)
 * Phần III: Cơ chế hoa hồng chủ nhà và phân bổ nội bộ
 * ==============================================================================
 */

export type MemberPackageId = 'ctv' | 'tpkd';

export interface MemberPackageBenefit {
  title: string;
  ctv: boolean | string;
  tpkdStarted: boolean | string;
  tpkdProfessional: boolean | string;
}

export interface MemberPackageDefinition {
  id: MemberPackageId;
  name: string;
  roleTitle: string;
  monthlyPrice: number;
  formattedPrice: string;
  subtitle: string;
  maxCtvMembers: number;        // 0 cho CTV, 5 cho Started, 15 cho Pro
  maxListings: number;          // Giới hạn bài đăng
  mediaKitLevel: 'Cơ bản' | 'Nâng cao';
  highlights: string[];
}

/**
 * 1. Đề xuất bảng giá thành viên
 */
export const MEMBER_PACKAGES: Record<MemberPackageId, MemberPackageDefinition> = {
  ctv: {
    id: 'ctv',
    name: 'Gói CTV',
    roleTitle: 'Cộng Tác Viên Kinh Doanh',
    monthlyPrice: 189000,
    formattedPrice: '189.000 đ/tháng',
    subtitle: 'Dành cho cá nhân môi giới độc lập',
    maxCtvMembers: 0,
    maxListings: 0, // Nhận kho nguồn hàng từ sàn & TPKD
    mediaKitLevel: 'Cơ bản',
    highlights: [
      'Tạo hồ sơ CTV & Cấp Member ID riêng',
      'Xem kho bất động sản được phép chia sẻ',
      'Gửi thông tin khách hàng (Khóa Lead Ba Mã)',
      'Theo dõi trạng thái khách hàng và giao dịch',
      'Nhận 55–75% phí môi giới khi giao dịch thành công',
    ],
  },
  tpkd: {
    id: 'tpkd',
    name: 'TPKD Professional',
    roleTitle: 'Trưởng Phòng Kinh Doanh Chuyên Nghiệp',
    monthlyPrice: 499000,
    formattedPrice: '499.000 đ/tháng',
    subtitle: 'Dành cho sàn nhánh hoặc đội ngũ quy mô',
    maxCtvMembers: 15,
    maxListings: 35,
    mediaKitLevel: 'Nâng cao',
    highlights: [
      'Quản lý tối đa 15 CTV trong nhóm',
      'Hạn mức đăng tin cao hơn (35 bài đăng)',
      'Quản lý và tự động phân phối khách hàng cho CTV',
      'Báo cáo KPI chi tiết từng CTV',
      'Dashboard doanh thu nhóm & phòng kinh doanh realtime',
      'Nhận 10% phí môi giới khi đóng góp được xác nhận',
    ],
  },
};

/**
 * 2. Ma trận quyền lợi so sánh chi tiết
 */
export const PACKAGE_BENEFITS_MATRIX: {
  category: string;
  benefits: MemberPackageBenefit[];
}[] = [
  {
    category: 'I. QUYỀN LỢI CƠ BẢN & TÁC NGHIỆP CÁ NHÂN',
    benefits: [
      { title: 'Mã thành viên riêng (Member ID)', ctv: true, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Xem nguồn hàng sạch đã xác minh', ctv: true, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Đăng ký khách hàng (Khóa Lead 3 Mã)', ctv: true, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Công cụ theo dõi tiến độ giao dịch', ctv: true, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Tài liệu truyền thông & Marketing Kit', ctv: 'Cơ bản', tpkdStarted: 'Nâng cao', tpkdProfessional: 'Nâng cao' },
      { title: 'Báo cáo hiệu quả cá nhân', ctv: true, tpkdStarted: true, tpkdProfessional: true },
    ],
  },
  {
    category: 'II. QUYỀN LỢI QUẢN LÝ & ĐỘI NGŨ',
    benefits: [
      { title: 'Tạo mạng lưới CTV thành viên', ctv: false, tpkdStarted: 'Tối đa 5 CTV', tpkdProfessional: 'Tối đa 15 CTV' },
      { title: 'Quản lý nhóm CTV & Phân công chăm sóc', ctv: false, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Dashboard doanh thu đội nhóm', ctv: false, tpkdStarted: true, tpkdProfessional: true },
      { title: 'Dashboard doanh thu phòng kinh doanh', ctv: false, tpkdStarted: true, tpkdProfessional: true },
    ],
  },
];

/**
 * III.1. Biểu tỷ lệ hoa hồng chủ nhà trả cho doanh nghiệp
 */
export interface SellerCommissionTier {
  minPrice: number;
  maxPrice: number | null;
  rateLabel: string;
  defaultRate: number;      // Tỷ lệ mặc định gợi ý (%)
  isNegotiable: boolean;
  notes: string;
}

export const SELLER_COMMISSION_TIERS: SellerCommissionTier[] = [
  {
    minPrice: 0,
    maxPrice: 5_000_000_000,
    rateLabel: '2,0%',
    defaultRate: 2.0,
    isNegotiable: false,
    notes: 'Cố định',
  },
  {
    minPrice: 5_000_000_000,
    maxPrice: 15_000_000_000,
    rateLabel: '1,5% – 2,0%',
    defaultRate: 1.8,
    isNegotiable: true,
    notes: 'Thương lượng',
  },
  {
    minPrice: 15_000_000_000,
    maxPrice: 50_000_000_000,
    rateLabel: '1,0% – 1,5%',
    defaultRate: 1.2,
    isNegotiable: true,
    notes: 'Thương lượng',
  },
  {
    minPrice: 50_000_000_000,
    maxPrice: null,
    rateLabel: 'Thỏa thuận riêng',
    defaultRate: 1.0,
    isNegotiable: true,
    notes: 'Theo từng BĐS giá trị cao',
  },
];

/**
 * Gợi ý tỷ lệ hoa hồng cho chủ nhà dựa trên giá trị BĐS
 */
export function getSuggestedCommissionTier(price: number): SellerCommissionTier {
  for (const tier of SELLER_COMMISSION_TIERS) {
    if (tier.maxPrice === null) {
      if (price >= tier.minPrice) return tier;
    } else if (price >= tier.minPrice && price < tier.maxPrice) {
      return tier;
    }
  }
  return SELLER_COMMISSION_TIERS[0];
}


export interface CommissionTerms {
  customerSource: 'ctv' | 'platform';
  tpkdContributionConfirmed: boolean;
}

export const INTERNAL_COMMISSION_RATES = {
  ctv: {
    solo: { platform: 25, ctv: 75, tpkd: 0 },
    assisted: { platform: 25, ctv: 65, tpkd: 10 },
  },
  platform: {
    solo: { platform: 40, ctv: 60, tpkd: 0 },
    assisted: { platform: 35, ctv: 55, tpkd: 10 },
  },
} as const;

export function splitBrokerageFee(receivedFee: number, terms: CommissionTerms) {
  if (!Number.isSafeInteger(receivedFee) || receivedFee < 0) {
    throw new RangeError('Phí môi giới phải là số nguyên đồng không âm');
  }
  const rates = INTERNAL_COMMISSION_RATES[terms.customerSource][
    terms.tpkdContributionConfirmed ? 'assisted' : 'solo'
  ];
  const platformFee = Math.round(receivedFee * rates.platform / 100);
  const tpkdCommission = Math.round(receivedFee * rates.tpkd / 100);
  return {
    ...terms,
    rates,
    totalCommission: receivedFee,
    platformFee,
    ctvCommission: receivedFee - platformFee - tpkdCommission,
    tpkdCommission,
  };
}

// Dự toán khi đàm phán. Đối soát theo phí thực thu.
export function calculateDealCommissionSplit(
  agreedPrice: number,
  terms: CommissionTerms,
  commissionRatePercent = getSuggestedCommissionTier(agreedPrice).defaultRate
) {
  if (!Number.isSafeInteger(agreedPrice) || agreedPrice < 0 ||
      !Number.isFinite(commissionRatePercent) || commissionRatePercent < 0 || commissionRatePercent > 100) {
    throw new RangeError('Giá hoặc tỷ lệ phí môi giới không hợp lệ');
  }
  const fee = Math.round(agreedPrice * commissionRatePercent / 100);
  return { agreedPrice, commissionRatePercent, ...splitBrokerageFee(fee, terms) };
}

export function membershipCharge(packageId: MemberPackageId, billing: 'monthly' | 'yearly', promoCode = '') {
  const monthly = MEMBER_PACKAGES[packageId].monthlyPrice;
  const base = billing === 'yearly' ? Math.floor(monthly * 0.8 / 1000) * 12000 : monthly;
  const discount = ['VIP2025', 'PROMO50', 'HANOI'].includes(promoCode) ? 50000 : 0;
  return base - discount;
}
