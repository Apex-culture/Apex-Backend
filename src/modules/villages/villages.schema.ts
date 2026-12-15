import { z } from 'zod';

const historicalMilestoneSchema = z.object({
  id: z.string().min(1),
  era: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
});

const sourceCitationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  publisher: z.string().min(1),
  year: z.number().int().min(1800).max(2100),
  url: z.string().url().optional().or(z.literal('')),
});

export const craftStepInputSchema = z.object({
  step_order: z.number().int().positive(),
  title: z.string().trim().min(2),
  short_label: z.string().trim().min(1),
  description: z.string().trim().min(5),
  media_url: z.string().trim().min(1),
  attribution_name: z.string().trim().min(2),
  consent_verified: z.boolean().default(false),
});

export const createVillageSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9-]+$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang'),
  name: z.string().trim().min(2),
  province: z.string().trim().min(2),
  district: z.string().trim().min(1),
  region: z.enum(['Miền Bắc', 'Miền Trung', 'Miền Nam']),
  category: z.enum(['Gốm', 'Mộc', 'Dệt', 'Tranh', 'Đá']),
  heritage_age: z.string().trim().min(1),
  short_description: z.string().trim().min(5),
  overview: z.string().trim().min(10),
  cultural_meaning: z.string().trim().min(10),
  hero_image: z.string().trim().min(1),
  gallery: z.array(z.string()).default([]),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  map_pos: z.object({
    x: z.number().min(0).max(100),
    y: z.number().min(0).max(100),
  }),
  pin_variant: z.enum(['jade', 'gold']).default('jade'),
  history_timeline: z.array(historicalMilestoneSchema).default([]),
  sources: z.array(sourceCitationSchema).default([]),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
  featured: z.boolean().default(false),
  craft_steps: z.array(craftStepInputSchema).optional(),
});

export const updateVillageSchema = createVillageSchema.partial();
