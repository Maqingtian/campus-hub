import { z } from "zod";

export const createAnswerSchema = z.object({
  content: z.string().trim().min(1).max(5000),
});

export const updateAnswerSchema = createAnswerSchema;
