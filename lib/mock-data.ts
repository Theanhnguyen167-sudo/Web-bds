
export interface ListingItem {

  id: string;
  code?: string;
  listing_code?: string;
  title: string;
  slug?: string;
  /** ID tài khoản đã tạo tin đăng (BẮT BUỘC để phân quyền thông báo cho đúng chủ tin) */
  ownerId?: string;
  createdBy?: string;
  price: number;
  pricePerM2: number;
  area: number;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  address: string;
  district: string;
  ward: string;
  lat: number;
  lng: number;
  type: "house" | "apartment" | "land" | "villa";
  images: string[];
  status: "active" | "pending" | "sold" | "rejected" | "draft" | "hidden" | "expired";
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt?: string;
  publishedAt?: string | null;
  rejectionReason?: string | null;
  city?: string;
  propertyType?: "house" | "apartment" | "land" | "villa";
  appointments?: number;
  propertyCode?: string;
  verificationStatus?: string;
  surveyDate?: string;
  surveyTimeSlot?: string;
  seller?: {
    fullName: string;
    phone: string;
    email?: string;
    sellerType?: string;
    companyName?: string;
    contactAddress?: string;
    showPhone?: boolean;
    allowEmailContact?: boolean;
    showCompany?: boolean;
    isPhoneVerified?: boolean;
  };
  planningZone: string;
  planningYear: number;
  legalStatus: string;
  direction?: string;
  description?: string;
  purpose?: "sale" | "rent";
  userId?: string;
  authorName?: string;
  authorPhone?: string;
  authorEmail?: string;
  authorAvatar?: string;
  sellerType?: string;
  companyName?: string;
  contactAddress?: string;
  showPhone?: boolean;
  allowEmailContact?: boolean;
  showCompany?: boolean;
  isPhoneVerified?: boolean;
  expiresAt?: string;
  durationDays?: number;
  featuredBadge?: string;
  users?: {
    full_name?: string;
    avatar_url?: string;
    phone?: string;
    role?: string;
  };
}

export const mockListings: ListingItem[] = [
  {
    id: "1",
    listing_code: "BDS-00001",
    ownerId: "u1",
    createdBy: "u1",
    title: "Nhà phố Đống Đa 5 tầng, mặt tiền 6m, gần Văn Miếu",
    price: 8500000000,
    pricePerM2: 85000000,
    area: 100,
    floors: 5,
    bedrooms: 4,
    bathrooms: 3,
    address: "Phố Hào Nam, Đống Đa, Hà Nội",
    district: "Đống Đa",
    ward: "Phường Ô Chợ Dừa",
    lat: 21.0285,
    lng: 105.8412,
    type: "house",
    images: [
      "https://images.unsplash.com/photo-1523217582562-09d0def993a6?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 234,
    createdAt: "2025-08-18",
    planningZone: "Đất ở đô thị",
    planningYear: 2030,
    legalStatus: "Sổ đỏ chính chủ",
    direction: "Đông Nam",
    description: "Vị trí đắc địa, ô tô vào nhà, trung tâm quận Đống Đa gần ga Cát Linh - Hà Đông và Văn Miếu Quốc Tử Giám. Nhà xây khung cột bê tông chắc chắn, thiết kế hiện đại full nội thất cao cấp.",
  },
  {
    id: "2",
    listing_code: "BDS-00002",
    ownerId: "u2",
    createdBy: "u2",
    title: "Căn hộ cao cấp Masteri West Heights Tây Mỗ, 2PN view hồ công viên",
    price: 3600000000,
    pricePerM2: 56250000,
    area: 64,
    floors: 1,
    bedrooms: 2,
    bathrooms: 2,
    address: "Đại đô thị Smart City, Nam Từ Liêm, Hà Nội",
    district: "Nam Từ Liêm",
    ward: "Phường Tây Mỗ",
    lat: 21.0028,
    lng: 105.7482,
    type: "apartment",
    images: [
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 512,
    createdAt: "2025-08-19",
    planningZone: "Đất ở đô thị cao tầng",
    planningYear: 2030,
    legalStatus: "Sổ hồng lâu dài",
    direction: "Đông Bắc",
    description: "Căn hộ tầng trung view trọn công viên trung tâm 10.2ha. Thiết kế thông minh tối ưu ánh sáng tự nhiên. Tiện ích chuẩn 5 sao gồm bể bơi tầng thượng, lounge cao cấp.",
  },
  {
    id: "3",
    listing_code: "BDS-00003",
    ownerId: "u3",
    createdBy: "u3",
    title: "Biệt thự song lập Tây Hồ view Hồ Tây thoáng mát, 180m2 sân vườn",
    price: 38000000000,
    pricePerM2: 211111111,
    area: 180,
    floors: 4,
    bedrooms: 5,
    bathrooms: 5,
    address: "Đường Quảng Khánh, Tây Hồ, Hà Nội",
    district: "Tây Hồ",
    ward: "Phường Quảng An",
    lat: 21.0625,
    lng: 105.8285,
    type: "villa",
    images: [
      "https://images.unsplash.com/photo-1613977257363-707ba9348227?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 840,
    createdAt: "2025-08-20",
    planningZone: "Đất ở sinh thái đô thị",
    planningYear: 2030,
    legalStatus: "Sổ đỏ chính chủ",
    direction: "Nam",
    description: "Khu vực biệt lập dành cho giới tinh hoa, cách mặt nước Hồ Tây 50m. Không khí trong lành, dân trí cao, an ninh 24/7, kiến trúc Tân cổ điển sang trọng.",
  },
  {
    id: "4",
    listing_code: "BDS-00004",
    ownerId: "u1",
    createdBy: "u1",
    title: "Nhà mặt phố Cầu Giấy kinh doanh sầm uất, 8 tầng thang máy",
    price: 24500000000,
    pricePerM2: 272222222,
    area: 90,
    floors: 8,
    bedrooms: 6,
    bathrooms: 8,
    address: "Phố Duy Tân, Cầu Giấy, Hà Nội",
    district: "Cầu Giấy",
    ward: "Phường Dịch Vọng Hậu",
    lat: 21.0315,
    lng: 105.7825,
    type: "house",
    images: [
      "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: false,
    views: 388,
    createdAt: "2025-08-21",
    planningZone: "Đất hỗn hợp thương mại & ở",
    planningYear: 2030,
    legalStatus: "Sổ đỏ lâu dài",
    direction: "Tây Bắc",
    description: "Tòa nhà văn phòng mặt phố công nghệ Duy Tân. Doanh thu cho thuê 110 triệu/tháng. PCCC đạt chuẩn nghiệm thu mới nhất.",
  },
  {
    id: "5",
    listing_code: "BDS-00005",
    ownerId: "u2",
    createdBy: "u2",
    title: "Đất thổ cư Hoàn Kiếm phố cổ, mặt tiền 5m kinh doanh khách sạn/homestay",
    price: 16800000000,
    pricePerM2: 240000000,
    area: 70,
    floors: 1,
    bedrooms: 0,
    bathrooms: 0,
    address: "Phố Hàng Bông, Hoàn Kiếm, Hà Nội",
    district: "Hoàn Kiếm",
    ward: "Phường Hàng Gai",
    lat: 21.0318,
    lng: 105.8495,
    type: "land",
    images: [
      "https://images.unsplash.com/photo-1628744448840-55bdb2497bd4?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1516156008625-3a9d6067fab5?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 620,
    createdAt: "2025-08-21",
    planningZone: "Khu bảo tồn phố cổ & dịch vụ du lịch",
    planningYear: 2030,
    legalStatus: "Sổ đỏ chính chủ",
    direction: "Đông",
    description: "Mảnh đất hiếm hoi còn lại tại lõi phố cổ Hoàn Kiếm. Phù hợp xây dựng Boutique Hotel hoặc chuỗi cafe/nhà hàng đón khách quốc tế.",
  },
  {
    id: "6",
    listing_code: "BDS-00006",
    ownerId: "u3",
    createdBy: "u3",
    title: "Biệt thự ven sông Vinhomes Riverside Long Biên, 300m2 đơn lập VIP",
    price: 48000000000,
    pricePerM2: 160000000,
    area: 300,
    floors: 3,
    bedrooms: 5,
    bathrooms: 6,
    address: "Khu đô thị Vinhomes Riverside, Long Biên, Hà Nội",
    district: "Long Biên",
    ward: "Phường Phúc Đồng",
    lat: 21.0425,
    lng: 105.9085,
    type: "villa",
    images: [
      "https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 930,
    createdAt: "2025-08-22",
    planningZone: "Khu đô thị sinh thái cao cấp",
    planningYear: 2030,
    legalStatus: "Sổ đỏ chính chủ",
    direction: "Đông Nam",
    description: "View sông sau nhà câu cá thư giãn, sân vườn cây xanh bao quanh. Đầy đủ nội thất nhập khẩu Châu Âu, trung tâm thương mại Vincom Plaza ngay gần.",
  },
  {
    id: "7",
    listing_code: "BDS-00007",
    ownerId: "u4",
    createdBy: "u4",
    title: "Căn hộ Vinhomes Metropolis Liễu Giai Ba Đình, 3PN full kính tràn viền",
    price: 9200000000,
    pricePerM2: 83636363,
    area: 110,
    floors: 1,
    bedrooms: 3,
    bathrooms: 2,
    address: "29 Liễu Giai, Ba Đình, Hà Nội",
    district: "Ba Đình",
    ward: "Phường Ngọc Khánh",
    lat: 21.0336,
    lng: 105.8143,
    type: "apartment",
    images: [
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1554995207-c18c203602cb?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: false,
    views: 410,
    createdAt: "2025-08-22",
    planningZone: "Đất trung tâm hành chính & ở",
    planningYear: 2030,
    legalStatus: "Sổ hồng vĩnh viễn",
    direction: "Bắc",
    description: "Vị trí vàng trung tâm quận Ba Đình, view panorama toàn cảnh Hồ Tây và Lotte Center. Hệ thống trường quốc tế, rạp chiếu phim, đại sứ quán lân cận.",
  },
  {
    id: "8",
    listing_code: "BDS-00008",
    ownerId: "u1",
    createdBy: "u1",
    title: "Nhà liền kề Thanh Xuân gần ngã tư sở, ngõ ô tô tránh đỗ ngày đêm",
    price: 7200000000,
    pricePerM2: 96000000,
    area: 75,
    floors: 4,
    bedrooms: 4,
    bathrooms: 4,
    address: "Phố Nguyễn Trãi, Thanh Xuân, Hà Nội",
    district: "Thanh Xuân",
    ward: "Phường Thượng Đình",
    lat: 20.9995,
    lng: 105.8152,
    type: "house",
    images: [
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1600566752355-35792bedcfea?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1512915922686-57c11dde9b6b?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: false,
    views: 290,
    createdAt: "2025-08-23",
    planningZone: "Đất ở hiện hữu chỉnh trang",
    planningYear: 2030,
    legalStatus: "Sổ đỏ phân lô",
    direction: "Tây Nam",
    description: "Khu phân lô cán bộ, an ninh tuyệt đối, gần ga Metro Thượng Đình và Royal City. Nhà tự xây tâm huyết, có giếng trời thoáng sáng.",
  },
  {
    id: "9",
    listing_code: "BDS-00009",
    title: "Đất đấu giá Hai Bà Trưng sát công viên Thống Nhất, sổ đỏ phân lô",
    price: 11500000000,
    pricePerM2: 143750000,
    area: 80,
    floors: 1,
    bedrooms: 0,
    bathrooms: 0,
    address: "Phố Lê Duẩn, Hai Bà Trưng, Hà Nội",
    district: "Hai Bà Trưng",
    ward: "Phường Nguyễn Du",
    lat: 21.0175,
    lng: 105.8425,
    type: "land",
    images: [
      "https://images.unsplash.com/photo-1500076656116-558758c991c1?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1545459720-aac8509eb02c?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 520,
    createdAt: "2025-08-23",
    planningZone: "Đất dịch vụ đô thị",
    planningYear: 2030,
    legalStatus: "Sổ đỏ cất két",
    direction: "Đông",
    description: "Đất vuông vắn không lỗi phong thủy, trước mặt là hồ Bảy Mẫu công viên Thống Nhất. Được cấp phép xây dựng 6 tầng 1 tum.",
    purpose: "sale",
  },
  {
    id: "10",
    listing_code: "BDS-00010",
    ownerId: "u2",
    createdBy: "u2",
    title: "Penthouse Duplex Sunshine Crystal Tây Hồ view trọn Sông Hồng",
    price: 28500000000,
    pricePerM2: 95000000,
    area: 300,
    floors: 2,
    bedrooms: 4,
    bathrooms: 4,
    address: "KĐT Ciputra, Tây Hồ, Hà Nội",
    district: "Tây Hồ",
    ward: "Phường Phú Thượng",
    lat: 21.0850,
    lng: 105.8050,
    type: "apartment",
    purpose: "sale",
    images: [
      "https://images.unsplash.com/photo-1567496898669-ee935f5f647a?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1512918728675-ed5a9ecdebfd?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1507089947368-19c1da9775ae?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 680,
    createdAt: "2025-08-24",
    planningZone: "Đất ở đô thị cao tầng",
    planningYear: 2030,
    legalStatus: "Sổ hồng lâu dài",
    direction: "Đông Bắc",
    description: "Penthouse Duplex thông tầng siêu sang tại Ciputra Tây Hồ. Bể bơi vô cực riêng trên cao, kính Low-E tràn viền ngắm trọn hoàng hôn Sông Hồng.",
  },
  {
    id: "11",
    listing_code: "BDS-00011",
    ownerId: "u4",
    createdBy: "u4",
    title: "Cho thuê căn hộ dịch vụ cao cấp Ba Đình full nội thất chuẩn 5 sao",
    price: 25000000,
    pricePerM2: 357000,
    area: 70,
    floors: 1,
    bedrooms: 2,
    bathrooms: 2,
    address: "Phố Đội Cấn, Ba Đình, Hà Nội",
    district: "Ba Đình",
    ward: "Phường Liễu Giai",
    lat: 21.0360,
    lng: 105.8190,
    type: "apartment",
    purpose: "rent",
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&auto=format&fit=crop&q=80",
    ],
    status: "active",
    isFeatured: true,
    views: 350,
    createdAt: "2025-08-25",
    planningZone: "Đất ở đô thị",
    planningYear: 2030,
    legalStatus: "Đầy đủ hợp đồng",
    direction: "Đông Nam",
    description: "Căn hộ dịch vụ cao cấp cho người nước ngoài và chuyên gia thuê. Đầy đủ tiện nghi máy giặt, máy sấy, dọn phòng tuần 3 lần, an ninh 24/7.",
  },
];

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  verificationStatus?: string;
  package: string;
  packageExpiry: string;
  aiReportsUsed: number;
  aiReportsLimit: number;
  listingsCount: number;
  listingsLimit?: number;
  listingDurationDays?: number;
  featuredListingsUsed?: number;
  featuredListingsLimit?: number;
  activeListings: number;
  avatar: string;
  agentCode?: string;
  ownerCode?: string;
  referredByAgentCode?: string;
}

export const mockUser: UserProfile = {
  id: "u1",
  name: "Nguyễn Văn An",
  email: "an@example.com",
  phone: "0988 123 456",
  role: "agent",
  verificationStatus: "verified",
  agentCode: "MG-00102",
  package: "ctv",
  packageExpiry: "2026-12-31",
  aiReportsUsed: 8,
  aiReportsLimit: 30,
  listingsCount: 12,
  listingsLimit: 50,
  listingDurationDays: 60,
  featuredListingsUsed: 2,
  featuredListingsLimit: 10,
  activeListings: 8,
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
};

export const mockAIReport = {
  id: "r1",
  listingId: "1",
  score: 82,
  planningScore: 90,
  amenityScore: 85,
  legalScore: 75,
  planningZone: "Đất ở đô thị",
  planningStatus: "Phù hợp xây dựng & Không quy hoạch treo",
  floorAreaRatio: 3.5,
  maxHeight: "21m (tối đa 6 tầng)",
  nearbyProjects: [
    { name: "Metro Line 2 (Nam Thăng Long - Trần Hưng Đạo)", distance: "1.2km", status: "construction", year: "2027" },
    { name: "Bệnh viện Ung Bướu mới", distance: "800m", status: "planning", year: "2026" },
    { name: "Lotte Mall Tây Hồ & Văn phòng", distance: "2.5km", status: "completed", year: "2023" },
    { name: "Mở rộng trục giao thông Đội Cấn - Hào Nam", distance: "300m", status: "construction", year: "2026" },
  ],
  amenities: [
    { type: "school", name: "Trường THCS Đống Đa & THPT Chu Văn An", distance: "500m", rating: 4.8 },
    { type: "hospital", name: "Bệnh viện Việt Đức & BV Bạch Mai", distance: "1.2km", rating: 4.7 },
    { type: "mall", name: "Vincom Center Phạm Ngọc Thạch", distance: "1.8km", rating: 4.6 },
    { type: "park", name: "Vườn hoa Hào Nam & Hồ Hoàng Cầu", distance: "200m", rating: 4.5 },
  ],
  aiAnalysis: "Bất động sản tọa lạc tại vị trí đắc địa thuộc quận Đống Đa với hệ sinh thái tiện ích hoàn chỉnh và hạ tầng giao thông kết nối metro hiện đại. Mức giá 85 triệu/m² nằm trong ngưỡng định giá hợp lý với tiềm năng tăng trưởng 14-18% trong vòng 24 tháng tới.",
  priceTrendPotential: 8.5,
  liquidityRating: "Rất Cao",
  legalRisk: "low",
  investmentRecommendation: "Nên mua để đầu tư dài hạn kết hợp khai thác dòng tiền cho thuê căn hộ dịch vụ cao cấp.",
};

export interface PackageChecklistItem {
  text: string;
  included: boolean;
}

export interface MockPackageItem {
  id: string;
  name: string;
  price: number;
  listings: number;
  duration: number;
  aiReports: number;
  features: string[];
  checklist: PackageChecklistItem[];
  isPopular: boolean;
}

export const mockPackages: MockPackageItem[] = [
  {
    id: "ctv_free",
    name: "CTV Free Tháng Đầu",
    price: 0,
    listings: 5,
    duration: 30,
    aiReports: 0,
    features: [
      "Miễn phí trải nghiệm tháng đầu cho môi giới mới",
      "Cấp Member ID định danh CTV riêng",
      "Khai thác kho nguồn hàng sạch đã xác minh",
      "Đăng ký bảo lưu khách hàng 72h chống trùng",
      "Nhận 55–75% phí môi giới khi giao dịch thành công",
    ],
    checklist: [
      { text: "Mã thành viên riêng (Member ID)", included: true },
      { text: "Xem nguồn hàng sạch đã xác minh", included: true },
      { text: "Đăng ký khách hàng (Khóa Lead 72h)", included: true },
      { text: "Nhận 55–75% phí môi giới", included: true },
      { text: "Tủ hàng cá nhân không giới hạn", included: false },
      { text: "Quản trị đội nhóm CTV", included: false },
    ],
    isPopular: false,
  },
  {
    id: "ctv",
    name: "Gói CTV Tiêu Chuẩn",
    price: 189000,
    listings: 15,
    duration: 30,
    aiReports: 0,
    features: [
      "Toàn quyền khai thác kho nhà mở KHÔNG GIỚI HẠN",
      "Quản lý tủ hàng cá nhân không giới hạn",
      "CRM chuyên sâu: Đăng ký bảo lưu khách 72h chống trùng",
      "Tải trọn bộ Marketing Kit sạch (ảnh HD, bài viết Zalo/FB)",
      "Gắn mã CTV (#CTV...) vào link giới thiệu căn nhà",
      "Ví hoa hồng đối soát 5 trạng thái minh bạch",
      "Bảo lưu 100% hoa hồng hợp lệ dù hết hạn gói",
    ],
    checklist: [
      { text: "Mã thành viên riêng (Member ID)", included: true },
      { text: "Toàn quyền khai thác kho nhà mở", included: true },
      { text: "Đăng ký khách hàng (Khóa Lead 72h)", included: true },
      { text: "Tủ hàng cá nhân & Marketing Kit sạch", included: true },
      { text: "Ví hoa hồng đối soát 5 trạng thái", included: true },
      { text: "Quản trị đội nhóm CTV", included: false },
    ],
    isPopular: true,
  },
  {
    id: "tpkd",
    name: "Gói TPKD Quản Trị",
    price: 499000,
    listings: 35,
    duration: 30,
    aiReports: 0,
    features: [
      "Toàn bộ đặc quyền của gói CTV Tiêu chuẩn",
      "Bảng điều khiển Quản trị đội nhóm chuyên biệt",
      "Quản lý danh sách thành viên CTV trực thuộc",
      "Mời thành viên CTV vào đội nhóm (xác nhận 2 chiều)",
      "Tiếp nhận hỗ trợ deal khó và hòa giải vướng mắc cọc",
      "Nhận Thù lao Quản lý (5 - 15 triệu/deal) theo thực tế",
      "Ưu tiên kết nối trực tiếp với Ban Pháp lý sàn",
      "Yêu cầu: Hồ sơ năng lực được duyệt trước khi kích hoạt",
    ],
    checklist: [
      { text: "Toàn bộ quyền lợi của Gói CTV", included: true },
      { text: "Bảng điều khiển Quản trị đội nhóm", included: true },
      { text: "Mời & điều phối CTV thành viên", included: true },
      { text: "Nhận Thù lao Quản lý theo từng deal", included: true },
      { text: "Hỗ trợ chuyên biệt từ Ban Pháp lý sàn", included: true },
      { text: "Xét duyệt hồ sơ quản trị trước khi cấp quyền", included: true },
    ],
    isPopular: false,
  },
  {
    id: "tpkd_started",
    name: "TPKD Started",
    price: 299000,
    listings: 10,
    duration: 30,
    aiReports: 30,
    features: [
      "Quản lý tối đa 5 CTV trong nhóm",
      "Đăng tin BĐS (Hạn mức dưới 10 bài đăng)",
      "Quản lý khách hàng và nguồn hàng của nhóm",
      "Theo dõi hiệu suất đội nhóm & Báo cáo hoa hồng",
      "Nhận 10% phí môi giới khi đóng góp được xác nhận",
      "Tài liệu truyền thông nâng cao",
    ],
    checklist: [
      { text: "Toàn bộ quyền lợi của Gói CTV", included: true },
      { text: "Quản lý tối đa 5 CTV trong nhóm", included: true },
      { text: "Đăng tối đa 10 tin BĐS", included: true },
      { text: "Dashboard doanh thu đội nhóm", included: true },
      { text: "Nhận 10% phí môi giới khi đóng góp được xác nhận", included: true },
      { text: "Phân phối khách hàng nâng cao", included: false },
    ],
    isPopular: false,
  },
  {
    id: "tpkd_professional",
    name: "TPKD Professional",
    price: 499000,
    listings: 35,
    duration: 60,
    aiReports: 100,
    features: [
      "Quản lý tối đa 15 CTV trong nhóm",
      "Hạn mức đăng tin cao hơn (35 bài đăng)",
      "Quản lý và tự động phân phối khách cho CTV",
      "Báo cáo KPI chi tiết từng CTV",
      "Dashboard doanh thu nhóm & phòng realtime",
      "Nhận 10% phí môi giới khi đóng góp được xác nhận",
    ],
    checklist: [
      { text: "Toàn bộ quyền lợi của TPKD Started", included: true },
      { text: "Quản lý tối đa 15 CTV trong nhóm", included: true },
      { text: "Đăng tối đa 35 tin BĐS", included: true },
      { text: "Tự động phân phối khách hàng cho CTV", included: true },
      { text: "Dashboard doanh thu phòng & Báo cáo KPI", included: true },
      { text: "Hỗ trợ chuyên biệt từ HaNoi Realty", included: true },
    ],
    isPopular: true,
  },
  {
    id: "free",
    name: "Free",
    price: 0,
    listings: 3,
    duration: 7,
    aiReports: 0,
    features: [
      "Đăng tối đa: 3 tin BĐS (Thời hạn 7 ngày)",
      "Xem bản đồ quy hoạch cơ bản",
      "Hỗ trợ cộng đồng trực tuyến",
    ],
    checklist: [
      { text: "Đăng tối đa: 3 tin BĐS (Thời hạn 7 ngày)", included: true },
      { text: "Xem bản đồ quy hoạch cơ bản", included: true },
      { text: "Hỗ trợ cộng đồng trực tuyến", included: true },
    ],
    isPopular: false,
  },
  {
    id: "basic",
    name: "Basic",
    price: 399000,
    listings: 20,
    duration: 30,
    aiReports: 5,
    features: [
      "Đăng tối đa: 20 tin BĐS (Thời hạn 30 ngày)",
      "2 tin nổi bật / tháng",
      "5 Báo cáo AI chuyên sâu & định giá",
      "Tra cứu bản đồ quy hoạch chi tiết",
      "Xuất file báo cáo PDF",
      "Hỗ trợ qua Ticket & Email",
    ],
    checklist: [
      { text: "Đăng tối đa: 20 tin BĐS (Thời hạn 30 ngày)", included: true },
      { text: "2 tin nổi bật / tháng", included: true },
      { text: "5 Báo cáo AI chuyên sâu & định giá", included: true },
      { text: "Tra cứu bản đồ quy hoạch chi tiết", included: true },
      { text: "Xuất file báo cáo PDF", included: true },
      { text: "Hỗ trợ qua Ticket & Email", included: true },
    ],
    isPopular: false,
  },
  {
    id: "pro",
    name: "Pro",
    price: 799000,
    listings: 50,
    duration: 60,
    aiReports: 30,
    features: [
      "Đăng tối đa: 50 tin BĐS (Thời hạn 60 ngày)",
      "10 tin nổi bật / tháng",
      "30 Báo cáo AI chuyên sâu & định giá",
      "Phân tích lớp quy hoạch 2030 & giá đất",
      "Xuất file báo cáo PDF chuẩn chuyên nghiệp",
      "Hỗ trợ ưu tiên 24/7",
    ],
    checklist: [
      { text: "Đăng tối đa: 50 tin BĐS (Thời hạn 60 ngày)", included: true },
      { text: "10 tin nổi bật / tháng", included: true },
      { text: "30 Báo cáo AI chuyên sâu & định giá", included: true },
      { text: "Phân tích lớp quy hoạch 2030 & giá đất", included: true },
      { text: "Xuất file báo cáo PDF chuẩn chuyên nghiệp", included: true },
      { text: "Hỗ trợ ưu tiên 24/7", included: true },
    ],
    isPopular: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: 1999000,
    listings: 250,
    duration: 90,
    aiReports: 150,
    features: [
      "Đăng tối đa: 250 tin BĐS (Thời hạn 90 ngày)",
      "40 tin nổi bật / tháng",
      "150 Báo cáo AI chuyên sâu & thẩm định giá",
      "Quản trị phân quyền đội ngũ môi giới",
      "Dedicated Account Manager",
    ],
    checklist: [
      { text: "Đăng tối đa: 250 tin BĐS (Thời hạn 90 ngày)", included: true },
      { text: "40 tin nổi bật / tháng", included: true },
      { text: "150 Báo cáo AI chuyên sâu & thẩm định giá", included: true },
      { text: "Quản trị phân quyền đội ngũ môi giới", included: true },
      { text: "Dedicated Account Manager", included: true },
    ],
    isPopular: false,
  },
];
