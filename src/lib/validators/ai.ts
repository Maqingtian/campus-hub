import { z } from "zod";

const aiHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "对话内容不能为空").max(2000, "单条对话不能超过 2000 个字符"),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, "请输入你想问 AI 的内容").max(2000, "单次提问不能超过 2000 个字符"),
  history: z.array(aiHistoryItemSchema).max(8, "上下文最多保留 8 条").default([]),
});

const aiDraftCurrentSchema = z.object({
  title: z.string().trim().max(120).optional(),
  content: z.string().trim().max(5000).optional(),
  location: z.string().trim().max(200).optional(),
  meetingPoint: z.string().trim().max(120).optional(),
  scheduleText: z.string().trim().max(200).optional(),
  contactNote: z.string().trim().max(200).optional(),
  tags: z.array(z.string().trim().max(16)).max(5).optional(),
});

export const aiDraftSchema = z.object({
  mode: z.enum(["question", "activity", "partner"]),
  prompt: z
    .string()
    .trim()
    .min(1, "请先告诉 AI 你的目标或约束")
    .max(2000, "提示词不能超过 2000 个字符"),
  current: aiDraftCurrentSchema.optional(),
});

export const aiAnswerDraftSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "请先告诉 AI 你希望回答的方向")
    .max(2000, "提示词不能超过 2000 个字符"),
  current: z.string().trim().max(5000, "回答草稿不能超过 5000 个字符").optional(),
});

export const aiPartnerApplicationDraftSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "请先告诉 AI 你的申请侧重点")
    .max(2000, "提示词不能超过 2000 个字符"),
  current: z.string().trim().max(1000, "申请备注不能超过 1000 个字符").optional(),
});
