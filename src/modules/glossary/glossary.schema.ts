import { z } from 'zod';

export const createGlossarySchema = z.object({
  village_id: z.string().trim().min(1),
  term: z.string().trim().min(1),
  category: z.enum(['Kỹ thuật', 'Nguyên liệu', 'Công cụ', 'Phong tục']),
  definition: z.string().trim().min(5),
  example_context: z.string().trim().min(3),
});
