import { z } from 'zod';

export const createContributionSchema = z.object({
  title: z.string().trim().min(4, 'Tiêu đề tối thiểu 4 ký tự').max(200),
  description: z.string().trim().min(10, 'Mô tả tối thiểu 10 ký tự'),
  village_id: z.string().trim().min(1, 'Bắt buộc chọn làng nghề'),
  village_name: z.string().trim().min(1),
  type: z.enum(['video', 'photo', 'interview']),
  media_url: z.string().trim().min(1, 'Bắt buộc cung cấp đường dẫn tư liệu'),
  attribution_name: z
    .string()
    .trim()
    .min(2, 'Bắt buộc ghi rõ tên nghệ nhân / nguồn ghi công'),
  contributor_role: z.enum(['Nghệ nhân', 'Cộng tác viên']),
  source_note: z.string().trim().min(3),
  consent_verified: z.boolean().default(false),
});

export const moderateContributionSchema = z.object({
  status: z.enum([
    'PENDING',
    'APPROVED',
    'REVISION_REQUESTED',
    'REJECTED',
    'PUBLISHED',
  ]),
  reviewer_note: z.string().trim().optional(),
});

export const toggleConsentSchema = z.object({
  consent_verified: z.boolean(),
});

