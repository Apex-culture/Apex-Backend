import { z } from 'zod';

export const ALLOWED_IMAGE_FORMATS = ['jpg', 'png', 'webp'] as const;
export const ALLOWED_VIDEO_FORMATS = ['mp4'] as const;

export const uploadSignatureSchema = z
  .object({
    resource_type: z.enum(['image', 'video']).default('image'),
    folder: z
      .enum(['contributions', 'artisans', 'villages', 'library'])
      .default('contributions'),
    format: z.string().trim().toLowerCase().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.format) return;
    const normalized = data.format === 'jpeg' ? 'jpg' : data.format;
    const allowed: readonly string[] =
      data.resource_type === 'image' ? ALLOWED_IMAGE_FORMATS : ALLOWED_VIDEO_FORMATS;
    if (!allowed.includes(normalized)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['format'],
        message: `Định dạng không được hỗ trợ cho ${data.resource_type}. Chỉ chấp nhận: ${allowed.join(', ')}.`,
      });
    }
  });

export type UploadSignatureInput = z.infer<typeof uploadSignatureSchema>;
