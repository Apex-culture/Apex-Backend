import { z } from 'zod';

export const createArtisanSchema = z.object({
  village_id: z.string().trim().min(1, 'Bắt buộc chọn làng nghề'),
  village_name: z.string().trim().min(1),
  attribution_name: z
    .string()
    .trim()
    .min(2, 'Bắt buộc điền đầy đủ tên ghi công nghệ nhân'),
  honorific_title: z.string().trim().min(1),
  years_of_craft: z.number().int().min(1).max(100),
  avatar_url: z.string().trim().min(1),
  quote: z.string().trim().min(5),
  bio: z.string().trim().min(10),
  story_title: z.string().trim().min(3),
  story_excerpt: z.string().trim().min(10),
  video_url: z.string().trim().min(1),
  video_duration: z.string().trim().min(1),
  video_subtitle_preview: z.string().trim().min(1),
  workshop_address: z.string().trim().min(3),
  etiquette_notes: z.array(z.string()).default([]),
  consent_verified: z.boolean().default(false),
  consent_signed_date: z.string().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
});

export const updateArtisanSchema = createArtisanSchema.partial();

