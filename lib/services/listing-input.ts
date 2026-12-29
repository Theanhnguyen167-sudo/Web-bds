import { z } from 'zod';

const numeric = z.coerce.number().finite().positive();
const trimmed = z.string().trim().min(1).max(240);
export const listingInput = z.object({
  title: trimmed, description: z.string().max(20000).optional(), address: trimmed, district: trimmed,
  price: numeric.max(9999999999999), area: numeric.max(999999),
  property_type: z.enum(['house', 'apartment', 'villa', 'land', 'commercial']),
  ward: z.string().max(160).optional(), lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  images: z.array(z.string().max(3500000).regex(/^(https?:\/\/|data:image\/(jpeg|jpg|png|webp);base64,|\/(?!\/))/i)).max(30),
  show_phone: z.boolean().optional(), author_name: trimmed.optional(), author_phone: z.string().max(30).optional(),
  floors: z.number().int().min(0).max(200).optional(),
  bedrooms: z.number().int().min(0).max(200).optional(),
  bathrooms: z.number().int().min(0).max(200).optional(),
  direction: z.string().max(100).optional(), legal_status: z.string().max(200).optional(),
});

export function listingFields({lat, lng, ...values}: Partial<z.infer<typeof listingInput>>) {
  return {
    ...values,
    ...(lat !== undefined && lng !== undefined ? { geom: 'POINT(' + lng + ' ' + lat + ')' } : {}),
    ...(values.area && values.price ? {price_per_m2: Math.round(values.price / values.area)} : {}),
  };
}

export const submissionInput = listingInput.extend({
  submission_id: z.string().uuid(),
  private_documents: z.array(z.string().max(80)).max(12).default([]),
  survey_date: z.string().max(50).optional(),
  survey_time_slot: z.string().max(100).optional(),
});

export const moderation = z.object({
  id: z.string().uuid(),
  status: z.enum(['active', 'rejected', 'hidden']),
  rejectionReason: z.string().trim().min(1).max(1200).optional(),
  rejection_reason: z.string().trim().min(1).max(1200).optional(),
});
