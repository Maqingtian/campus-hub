import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

const questionTagSchema = z
  .string()
  .trim()
  .min(1, "标签不能为空")
  .max(16, "单个标签不能超过 16 个字符");

export const createQuestionSchema = z.object({
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(5000),
  tags: z.array(questionTagSchema).max(5, "最多只能添加 5 个标签").default([]),
});

export const updateQuestionSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    content: z.string().trim().min(1).max(5000).optional(),
    tags: z.array(questionTagSchema).max(5, "最多只能添加 5 个标签").optional(),
  })
  .refine((value) => value.title !== undefined || value.content !== undefined || value.tags !== undefined, {
    message: "至少提供一个可更新字段",
  });

export const questionListQuerySchema = paginationQuerySchema.extend({
  tag: z.string().trim().optional(),
});
