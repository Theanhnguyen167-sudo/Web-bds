export interface Visit {
  id: string;
  listingId: string;
  listingTitle: string;
  listingCode: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  date: string;
  time: string;
  note: string;
  purpose: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  brokerReferralCode?: string;
  createdAt: string;
}
