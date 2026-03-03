import { z } from "zod";
import { paginationQuerySchema } from "@/lib/validators/common";

export const createPartnerPostSchema = z.object({
  typeCode: z.string().trim().min(1).max(40),
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(5000),
  maxMembers: z.number().int().positive().max(1000).optional(),
});

export const updatePartnerPostSchema = z
  .object({
    typeCode: z.string().trim().min(1).max(40).optional(),
    title: z.string().trim().min(1).max(120).optional(),
    content: z.string().trim().min(1).max(5000).optional(),
    maxMembers: z.number().int().positive().max(1000).nullable().optional(),
    status: z.enum(["OPEN", "CLOSED"]).optional(),
  })
  .refine(
    (value) =>
      value.typeCode !== undefined ||
      value.title !== undefined ||
      value.content !== undefined ||
      value.maxMembers !== undefined ||
      value.status !== undefined,
    { message: "至少提供一个可更新字段" },
  );

export const createPartnerApplicationSchema = z.object({
  message: z.string().trim().max(1000).optional(),
});

export const reviewPartnerApplicationSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});

export const partnerListQuerySchema = paginationQuerySchema.extend({
  type: z.string().trim().optional(),
  mine: z
    .string()
    .optional()
    .transform((value) => value === "true"),
});
