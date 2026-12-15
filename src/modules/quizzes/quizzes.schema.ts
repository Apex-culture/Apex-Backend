import { z } from 'zod';

export const createQuizQuestionSchema = z.object({
  village_id: z.string().trim().min(1),
  category_label: z.string().trim().min(1),
  question: z.string().trim().min(5),
  options: z.tuple([
    z.string().trim().min(1),
    z.string().trim().min(1),
    z.string().trim().min(1),
    z.string().trim().min(1),
  ]),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(5),
});

export const submitQuizSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
});
