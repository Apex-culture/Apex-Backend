import { z } from 'zod';

export const createFeedbackSchema = z.object({
  message: z.string().trim().min(5, 'Nội dung phản hồi tối thiểu 5 ký tự').max(2000),
  category: z.enum(['content_feedback', 'bug_report', 'general']).default('content_feedback'),
});
