import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

export const createActivitySchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    content: z.string().trim().min(1).max(5000),
    location: z.string().trim().min(1).max(200),
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    capacity: z.number().int().positive().max(10000).optional(),
  })
  .refine((value) => new Date(value.endAt).getTime() > new Date(value.startAt).getTime(), {
    message: "结束时间必须晚于开始时间",
    path: ["endAt"],
  });

export const activityListQuerySchema = paginationQuerySchema.extend({
  includeHidden: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});

export const activityVisibilitySchema = z.object({
  isHidden: z.boolean(),
});
