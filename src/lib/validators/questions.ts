import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

export const createQuestionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(5000),
});

export const updateQuestionSchema = createQuestionSchema.partial().refine(
  (value) => value.title !== undefined || value.content !== undefined,
  { message: "至少提供一个可更新字段" },
);

export const questionListQuerySchema = paginationQuerySchema;
