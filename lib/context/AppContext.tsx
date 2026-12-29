'use client';

import { readProfile, accountFetch } from '@/lib/firebase/request';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { mockUser, ListingItem } from '@/lib/mock-data';
import { createClient } from '@/lib/supabase/client';
import { toggleSavedListing, getSavedListings } from '@/lib/supabase/queries/saved';
import { PlanningZoneItem, DEFAULT_PLANNING_ZONES } from '@/lib/planning/planning-utils';
import { getAllHanoiPlanningZones } from '@/lib/planning/hanoi-planning-db';
import {
  getPlanningZonesFromSupabase,
  savePlanningZoneToSupabase,
  deletePlanningZoneFromSupabase,
} from '@/lib/supabase/queries/planning';
import { auth as firebaseAuth } from '@/lib/firebase/config';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { parseLocationCoordinates } from '@/lib/utils';
import { getListingIdentifier } from '@/lib/identification';
import { normalizeListingImages } from '@/lib/listing-images';

import {
  getLocalListings,
  saveLocalListings,
  createListingRecord,
  updateListingRecord,
  approveListingRecord,
  rejectListingRecord,
  toggleHideListingRecord,
  deleteListingRecord,
  renewListingRecord,
  toggleFeaturedListingRecord,
  getListingExpiryInfo,
  EVENT_LISTINGS_UPDATED,
  TEST_SELLERS,
  TEST_SELLERS_LIST,
} from '@/lib/services/listing-service';
import {
  getPackageDefinition,
  calculatePackageExpiry,
  PackageTierId,
} from '@/lib/packages/package-config';

export interface ToastItem {
  id: string;
  message: string;
  type?: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextType {
  authReady: boolean;
  user: typeof mockUser | null;
  setUser: React.Dispatch<React.SetStateAction<typeof mockUser | null>>;
  upgradeUserPackage: (packageId: string, billing?: 'monthly' | 'yearly') => void;
  incrementAiReportUsage: () => boolean;
  incrementFeaturedUsage: () => boolean;
  listings: ListingItem[];
  setListings: React.Dispatch<React.SetStateAction<ListingItem[]>>;
  savedListingIds: string[];
  toggleSaveListing: (id: string) => Promise<void>;
  activeListingId: string | null;
  setActiveListingId: (id: string | null) => void;
  hoveredListingId: string | null;
  setHoveredListingId: (id: string | null) => void;
  showPlanningOverlay: boolean;
  setShowPlanningOverlay: React.Dispatch<React.SetStateAction<boolean>>;
  toasts: ToastItem[];
  addToast: (message: string, type?: ToastItem['type']) => void;
  removeToast: (id: string) => void;
  addNewListing: (listing: Partial<ListingItem>) => Promise<string>;
  updateListing: (id: string, updates: Partial<ListingItem>) => Promise<ListingItem | null>;
  deleteListing: (id: string) => Promise<void>;
  hideListing: (id: string, forceHidden?: boolean) => Promise<void>;
  renewListing: (id: string, durationDays?: number) => void;
  toggleFeaturedListing: (id: string, isFeatured?: boolean) => void;
  updateListingStatus: (
    id: string,
    status: 'active' | 'pending' | 'rejected' | 'hidden' | 'expired' | 'sold',
    reason?: string
  ) => Promise<void>;
  refreshListings: () => Promise<void>;
  planningZones: PlanningZoneItem[];
  setPlanningZones: React.Dispatch<React.SetStateAction<PlanningZoneItem[]>>;
  selectedPlanningZoneId: string | null;
  setSelectedPlanningZoneId: (id: string | null) => void;
  addPlanningZone: (zone: Partial<PlanningZoneItem>) => string;
  importPlanningZones: (newZones: PlanningZoneItem[]) => number;
  deletePlanningZone: (id: string) => void;
  resetPlanningZonesToDefault: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const USER_LISTINGS_STORAGE_KEY = 'hanoi_platform_user_listings';

export const getStoredUserListings = (): ListingItem[] => {
  return getLocalListings();
};

export const saveStoredUserListings = (items: ListingItem[]) => {
  saveLocalListings(items);
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<typeof mockUser | null>(null);
  const generation = React.useRef(0);
  const [authReady, setAuthReady] = useState(false);

  // Nâng cấp / Chuyển đổi gói cước hội viên và áp dụng tức thì
  const upgradeUserPackage = (packageId: string, billing: 'monthly' | 'yearly' = 'monthly') => {
    const pkgDef = getPackageDefinition(packageId);
    const expiry = calculatePackageExpiry(billing);
    setUser((prev) => {
      const base = prev || {
        id: 'u1',
        name: 'Nguyễn Văn An',
        email: 'an@example.com',
        phone: '0988 123 456',
        role: 'agent',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        activeListings: 0,
        listingsCount: 0,
      };
      const updated: typeof mockUser = {
        ...base,
        package: pkgDef.name,
        packageExpiry: expiry,
        listingsLimit: pkgDef.limits.maxListings,
        listingDurationDays: pkgDef.limits.listingDurationDays,
        featuredListingsLimit: pkgDef.limits.featuredListings,
        featuredListingsUsed: 0,
        aiReportsLimit: pkgDef.limits.aiReports,
        aiReportsUsed: 0,
      };
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('hanoi_current_user', JSON.stringify(updated));
        } catch {}
      }
      return updated;
    });
  };

  // Tiêu hao 1 lượt phân tích AI nếu còn hạn mức
  const incrementAiReportUsage = (): boolean => {
    if (!user) return false;
    const pkgDef = getPackageDefinition(user.package);
    const currentLimit = user.aiReportsLimit !== undefined ? user.aiReportsLimit : pkgDef.limits.aiReports;
    if (user.aiReportsUsed >= currentLimit) {
      return false;
    }
    const nextUsed = user.aiReportsUsed + 1;
    const updated = { ...user, aiReportsUsed: nextUsed };
    setUser(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('hanoi_current_user', JSON.stringify(updated));
      } catch {}
    }
    return true;
  };

  // Tiêu hao 1 suất tin nổi bật nếu còn hạn mức
  const incrementFeaturedUsage = (): boolean => {
    if (!user) return false;
    const pkgDef = getPackageDefinition(user.package);
    const currentLimit = user.featuredListingsLimit !== undefined ? user.featuredListingsLimit : pkgDef.limits.featuredListings;
    const currentUsed = user.featuredListingsUsed || 0;
    if (currentUsed >= currentLimit) {
      return false;
    }
    const updated = { ...user, featuredListingsUsed: currentUsed + 1 };
    setUser(updated);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('hanoi_current_user', JSON.stringify(updated));
      } catch {}
    }
    return true;
  };

  // Chỉ lưu thông tin hiển thị, quyền do API xác minh lại ở mỗi yêu cầu.
  useEffect(() => {
    if (user && typeof window !== 'undefined') {
      try {
        const sanitized = { ...user };
        if (sanitized.role !== 'agent' && sanitized.role !== 'broker' && sanitized.role !== 'agency') {
          delete (sanitized as any).agentCode;
          delete (sanitized as any).agent_code;
        }
        if (sanitized.role !== 'owner') {
          delete (sanitized as any).ownerCode;
          delete (sanitized as any).owner_code;
        }
        localStorage.setItem('hanoi_current_user', JSON.stringify(sanitized));
      } catch {}
    }
  }, [user]);

  const [listings, setListings] = useState<ListingItem[]>([]);

  // Lắng nghe cập nhật real-time từ Single Source of Truth
  useEffect(() => {
    const handleSync = () => {
      setListings(getLocalListings());
    };
    window.addEventListener(EVENT_LISTINGS_UPDATED, handleSync);

    return () => {
      window.removeEventListener(EVENT_LISTINGS_UPDATED, handleSync);
    };
  }, []);
  const [savedListingIds, setSavedListingIds] = useState<string[]>([]);
  const saveVersion = React.useRef(0);

  useEffect(() => {
    if (!user?.id || !firebaseAuth.currentUser) return;
    const snapshot = ++saveVersion.current;
    const controller = new AbortController();
    accountFetch('/api/saved-listings', { signal: controller.signal })
      .then(res => res.json()).then(json => {
        if (snapshot === saveVersion.current && !controller.signal.aborted && json.success) setSavedListingIds(json.data);
      }).catch(() => { if (!controller.signal.aborted) addToast('Chưa tải được Giỏ nhà.', 'warning'); });
    return () => controller.abort();
  }, [user?.id]);
  const [activeListingId, setActiveListingId] = useState<string | null>(null);
  const [hoveredListingId, setHoveredListingId] = useState<string | null>(null);
  const [showPlanningOverlay, setShowPlanningOverlay] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [planningZones, setPlanningZones] = useState<PlanningZoneItem[]>(() => {
    try {
      const all = getAllHanoiPlanningZones();
      return all.length > 0 ? all : DEFAULT_PLANNING_ZONES;
    } catch {
      return DEFAULT_PLANNING_ZONES;
    }
  });
  const [selectedPlanningZoneId, setSelectedPlanningZoneId] = useState<string | null>(null);

  useEffect(() => {
    let version = 0;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async session => {
      const request = ++version;
      generation.current++;
      saveLocalListings([]);
      setAuthReady(false);
      try { localStorage.removeItem('hanoi_current_user'); } catch {}
      setUser(null);
      setSavedListingIds([]);
      if (session) {
        try {
          const profile = await readProfile(session);
          if (request === version) setUser(profile);
        } catch {
          // Registration initializes the profile after Firebase creates the identity.
        }
      }
      if (request === version) setAuthReady(true);
    });
    return () => { version++; unsubscribe(); };
  }, []);

  const addToast = (message: string, type: ToastItem['type'] = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    // Auto dismiss after 3.5s
    setTimeout(() => {
      removeToast(id);
    }, 3500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const saving = React.useRef(new Set<string>());
  const handleToggleSaveListing = async (id: string) => {
    if (saving.current.has(id)) return;
    if (!user) {
      addToast('Đăng nhập để lưu bất động sản này', 'warning');
      return;
    }
    saveVersion.current++;
    saving.current.add(id);
    const identity = firebaseAuth.currentUser?.uid;
    const isSaved = savedListingIds.includes(id);
    try {
      const response = await accountFetch('/api/saved-listings', {
        method: isSaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: id }),
      });
      if (!response.ok || !(await response.json()).success) throw new Error();
      if (firebaseAuth.currentUser?.uid !== identity) return;
      setSavedListingIds(prev => isSaved ? prev.filter(item => item !== id) : [...new Set([...prev, id])]);
      addToast(isSaved ? 'Đã bỏ lưu bất động sản' : 'Đã lưu vào Giỏ nhà', 'success');
    } catch {
      addToast('Chưa cập nhật được Giỏ nhà. Vui lòng thử lại.', 'error');
    } finally { saving.current.delete(id); }
  };


  const refreshListings = async () => {
    const request = ++generation.current;
    try {
      const endpoint = user?.role === 'admin' ? '/api/listings?status=all' : '/api/listings?status=active';
      const res = await accountFetch(endpoint);
      if (!res.ok) throw new Error('Không tải được kho hàng.');
      const own = user && user.role !== 'admin' ? await accountFetch('/api/listings?author=me&status=all') : null;
      if (own && !own.ok) throw new Error('Không tải được hồ sơ đã gửi.');
      let supabaseListings: ListingItem[] = [];
      if (res.ok) {
        const json = await res.json();
        if (own) {
          const mine = await own.json();
          if (!mine.success) throw new Error('Chưa tải được tin cá nhân.');
          json.data = [...new Map([...json.data, ...mine.data].map(row => [row.id, row])).values()];
        }
        if (!json.success || !Array.isArray(json.data)) throw new Error();
        if (json.data.length > 0) {
          supabaseListings = json.data.map((row: any) => {
            const coords = parseLocationCoordinates(row.geom || row.location, row.district);
            const lat = typeof row.lat === 'number' && !isNaN(row.lat) && row.lat !== 0 ? row.lat : coords.lat;
            const lng = typeof row.lng === 'number' && !isNaN(row.lng) && row.lng !== 0 ? row.lng : coords.lng;

            const area = Number(row.area) || 0;
            const price = Number(row.price) || 0;
            const pricePerM2 = row.price_per_m2 || Math.round(price / (area || 1));

            const autoDesc = row.description || '';
            return {
              id: row.id, code: row.listing_code, listing_code: row.listing_code, propertyCode: row.listing_code, rejectionReason: row.rejection_reason,
              title: row.title,
              price,
              pricePerM2,
              area,
              floors: row.floors ?? 0,
              bedrooms: row.bedrooms ?? 0,
              bathrooms: row.bathrooms ?? 0,
              address: row.address,
              district: row.district,
              ward: row.ward || '',
              lat,
              lng,
              type: row.property_type || 'house',
              images: normalizeListingImages(row.images, row.property_type),
              status: row.status || 'active',
              isFeatured: row.is_featured || false,
              views: row.views ?? row.views_count ?? 0,
              createdAt: row.created_at ? row.created_at.split('T')[0] : new Date().toISOString().split('T')[0],
              planningZone: row.planning_zone || 'Đất ở đô thị',
              planningYear: 2030,
              legalStatus: row.legal_status || 'Chưa cập nhật',
              direction: row.direction || 'Chưa cập nhật',
              description: autoDesc,
              userId: row.user_id,
              ownerId: row.user_id,
              createdBy: row.user_id,
              authorName: row.users?.full_name || row.author_name,
              authorPhone: row.users?.phone || row.author_phone,
              authorEmail: row.author_email,
              authorAvatar: row.users?.avatar_url || row.author_avatar,
              users: row.users,
            };
          });
        }
      }

      if (request === generation.current) saveLocalListings(supabaseListings);
    } catch {
      if (request === generation.current) addToast('Không tải được dữ liệu kho hàng. Vui lòng tải lại.', 'warning');
    }
  };

  useEffect(() => {
    saveLocalListings([]);
    if (!authReady) return;
    void refreshListings();
    const reload = () => { void refreshListings(); };
    window.addEventListener('focus', reload);
    return () => {
      generation.current++;
      window.removeEventListener('focus', reload);
    };
  }, [user?.id, user?.role, authReady]);

  const addNewListing = async (newListingData: Partial<ListingItem>): Promise<string> => {
    const created = await createListingRecord(newListingData, user);
    if (firebaseAuth.currentUser) await refreshListings();
    setListings(getLocalListings());
    addToast('⏳ Tin đăng đã gửi thành công và đang chờ Admin kiểm duyệt!', 'info');
    return created.id;
  };

  const updateListing = async (id: string, updates: Partial<ListingItem>): Promise<ListingItem | null> => {
    const updated = await updateListingRecord(id, updates, user, user?.role === 'admin');
    if (!updated) throw new Error('Không tìm thấy tin đăng.');
    if (updated) {
      setListings(getLocalListings());
      if (updated.status === 'pending') {
        addToast('Tin đăng đã được cập nhật và chuyển sang trạng thái Chờ duyệt lại', 'info');
      } else {
        addToast('Đã lưu thay đổi tin đăng thành công', 'success');
      }
    }
    return updated;
  };

  const deleteListing = async (id: string): Promise<void> => {
    try { await deleteListingRecord(id); } catch { addToast('Chưa xóa được tin.', 'error'); return; }
    setListings(getLocalListings());
    addToast('Đã xóa tin đăng thành công', 'info');
  };

  const hideListing = async (id: string, forceHidden?: boolean): Promise<void> => {
    try { if (!await toggleHideListingRecord(id, forceHidden)) throw new Error(); } catch { addToast('Chưa lưu được trạng thái tin.', 'error'); return; }
    setListings(getLocalListings());
    addToast('Đã cập nhật trạng thái hiển thị của tin đăng', 'info');
  };

  const renewListing = (id: string, durationDays?: number) => {
    const pkg = getPackageDefinition(user?.package);
    const days = durationDays || pkg.limits.listingDurationDays || 30;
    const updated = renewListingRecord(id, days);
    if (updated) {
      setListings(getLocalListings());
      addToast(`🎉 Đã gia hạn tin đăng thành công thêm ${days} ngày! Tin đã được kích hoạt lại.`, 'success');
    }
  };

  const toggleFeaturedListing = (id: string, isFeatured?: boolean) => {
    const pkg = getPackageDefinition(user?.package);
    const badge = pkg.name.toUpperCase();
    const currentList = getLocalListings();
    const currentItem = currentList.find((l) => l.id === id);
    const nextState = isFeatured !== undefined ? isFeatured : !currentItem?.isFeatured;

    if (nextState) {
      if (pkg.limits.featuredListings <= 0) {
        addToast(`Gói ${pkg.name} không hỗ trợ tính năng Tin Nổi Bật. Vui lòng nâng cấp Gói Basic trở lên để ghim tin Top 1!`, 'warning');
        return;
      }
      const featuredUsed = currentList.filter((l) => l.ownerId === user?.id && l.isFeatured).length;
      if (featuredUsed >= pkg.limits.featuredListings) {
        addToast(`Hạn mức tin nổi bật của bạn đã đạt giới hạn (${featuredUsed}/${pkg.limits.featuredListings} tin). Nâng cấp gói để thêm lượt đẩy Top!`, 'warning');
        return;
      }
    }

    const updated = toggleFeaturedListingRecord(id, nextState, badge);
    if (updated) {
      setListings(getLocalListings());
      if (nextState) {
        addToast(`⭐ Đã ghim tin lên TOP 1 Tìm kiếm thành công (Gói ${pkg.name})!`, 'success');
      } else {
        addToast('Đã tắt ghim nổi bật của tin đăng', 'info');
      }
    }
  };

  const updateListingStatus = async (
    id: string,
    status: 'active' | 'pending' | 'rejected' | 'hidden' | 'expired' | 'sold',
    reason?: string
  ): Promise<void> => {
    if (status === 'active') {
      await approveListingRecord(id);
    } else if (status === 'rejected') {
      await rejectListingRecord(id, reason || 'Thông tin chưa đạt yêu cầu kiểm duyệt');
    } else if (status === 'hidden') {
      await toggleHideListingRecord(id, true);
    } else {
      await updateListingRecord(id, { status }, user, true);
    }
    setListings(getLocalListings());
  };

  // Load planning zones from Supabase (fallback to localStorage / DEFAULT_PLANNING_ZONES)
  useEffect(() => {
    let isMounted = true;
    async function loadPlanning() {
      try {
        const dbZones = await getPlanningZonesFromSupabase();
        if (isMounted && dbZones && dbZones.length > 0) {
          setPlanningZones(dbZones);
          if (typeof window !== 'undefined') {
            localStorage.setItem('hanoi_planning_zones', JSON.stringify(dbZones));
          }
          return;
        }
      } catch (err) {
        console.warn('Lỗi lấy quy hoạch từ Supabase, fallback về localStorage:', err);
      }

      // Fallback nếu Supabase trống hoặc chưa có mạng
      try {
        if (typeof window !== 'undefined') {
          const saved = localStorage.getItem('hanoi_planning_zones');
          if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0 && isMounted) {
              setPlanningZones(parsed);
            }
          }
        }
      } catch (e) {
        console.warn('Failed to parse planning zones from localStorage', e);
      }
    }

    loadPlanning();
    return () => {
      isMounted = false;
    };
  }, []);

  const savePlanningZonesToStorage = (zones: PlanningZoneItem[]) => {
    setPlanningZones(zones);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('hanoi_planning_zones', JSON.stringify(zones));
      }
    } catch (e) {
      console.warn('Failed to save planning zones to localStorage', e);
    }
  };

  const addPlanningZone = (zone: Partial<PlanningZoneItem>): string => {
    const id = zone.id || 'zone_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const newZone: PlanningZoneItem = {
      id,
      code: zone.code || 'ODT-NEW',
      name: zone.name || 'Phân khu quy hoạch mới',
      district: zone.district || 'Cầu Giấy',
      color: zone.color || '#3b82f6',
      areaHa: zone.areaHa || 100,
      maxFloors: zone.maxFloors ?? 5,
      density: zone.density || '60%',
      status: zone.status || 'published',
      type: zone.type || 'residential',
      planYear: zone.planYear || 2030,
      coordinates: zone.coordinates && zone.coordinates.length >= 3 ? zone.coordinates : [
        [21.0300, 105.7800],
        [21.0400, 105.7900],
        [21.0350, 105.8000],
        [21.0250, 105.7900],
      ],
      sourceFile: zone.sourceFile,
      floorAreaRatio: zone.floorAreaRatio || 3.5,
      maxHeight: zone.maxHeight || (zone.maxFloors ? `${zone.maxFloors} tầng` : 'Không áp dụng'),
    };
    const updated = [newZone, ...planningZones];
    savePlanningZonesToStorage(updated);
    setSelectedPlanningZoneId(id);

    // Đồng bộ lên Supabase PostGIS nền
    savePlanningZoneToSupabase(newZone).then((res) => {
      if (res.success) {
        console.log('[Supabase] Đã đồng bộ phân khu quy hoạch:', newZone.name);
      } else {
        console.warn('[Supabase] Lưu quy hoạch thất bại (sẽ lưu offline):', res.error);
      }
    });

    addToast(`🎉 Đã thêm phân khu "${newZone.name}" vào bản đồ quy hoạch!`, 'success');
    return id;
  };

  const importPlanningZones = (newZones: PlanningZoneItem[]): number => {
    if (!newZones.length) return 0;
    const updated = [...newZones, ...planningZones];
    savePlanningZonesToStorage(updated);
    if (newZones[0]?.id) {
      setSelectedPlanningZoneId(newZones[0].id);
    }

    // Đồng bộ hàng loạt lên Supabase
    Promise.all(newZones.map((z) => savePlanningZoneToSupabase(z))).then(() => {
      console.log(`[Supabase] Đã đồng bộ ${newZones.length} phân khu lên Database.`);
    });

    addToast(`🎉 Đã nhập thành công ${newZones.length} phân khu quy hoạch vào bản đồ!`, 'success');
    return newZones.length;
  };

  const deletePlanningZone = (id: string) => {
    const updated = planningZones.filter((z) => z.id !== id);
    savePlanningZonesToStorage(updated);
    if (selectedPlanningZoneId === id) {
      setSelectedPlanningZoneId(null);
    }

    // Xóa trên Supabase
    deletePlanningZoneFromSupabase(id).then((ok) => {
      if (ok) console.log('[Supabase] Đã xóa phân khu ID:', id);
    });

    addToast('Đã xóa phân khu khỏi bản đồ', 'info');
  };

  const resetPlanningZonesToDefault = () => {
    savePlanningZonesToStorage(DEFAULT_PLANNING_ZONES);
    setSelectedPlanningZoneId(null);
    addToast('Đã khôi phục dữ liệu quy hoạch mặc định', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        authReady,
        user,
        setUser,
        upgradeUserPackage,
        incrementAiReportUsage,
        incrementFeaturedUsage,
        listings,
        setListings,
        savedListingIds,
        toggleSaveListing: handleToggleSaveListing,
        activeListingId,
        setActiveListingId,
        hoveredListingId,
        setHoveredListingId,
        showPlanningOverlay,
        setShowPlanningOverlay,
        toasts,
        addToast,
        removeToast,
        addNewListing,
        updateListing,
        deleteListing,
        hideListing,
        renewListing,
        toggleFeaturedListing,
        updateListingStatus,
        refreshListings,
        planningZones,
        setPlanningZones,
        selectedPlanningZoneId,
        setSelectedPlanningZoneId,
        addPlanningZone,
        importPlanningZones,
        deletePlanningZone,
        resetPlanningZonesToDefault,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
