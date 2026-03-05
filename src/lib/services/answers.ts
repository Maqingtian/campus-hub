import type { Role } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/services/notifications";

// 创建回答，要求问题未被软删除。
export async function createAnswer(questionId: string, authorId: string, content: string) {
  const question = await prisma.question.findFirst({
    where: {
      id: questionId,
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      authorId: true,
    },
  });

  if (!question) {
    throw new AppError("问题不存在或已删除", "NOT_FOUND", 404);
  }

  const answer = await prisma.answer.create({
    data: {
      questionId,
      authorId,
      content,
    },
    select: {
      id: true,
      questionId: true,
      authorId: true,
      content: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // 非本人回复时，向提问者发送站内通知。
  if (question.authorId !== authorId) {
    await createNotification({
      userId: question.authorId,
      actorId: authorId,
      type: "QUESTION_ANSWERED",
      title: "你的问题收到了新回答",
      content: `《${question.title}》有新回复`,
      link: `/questions/${questionId}`,
      payload: {
        questionId,
        answerId: answer.id,
      },
    });
  }

  return answer;
}

// 更新回答，仅作者或管理员可执行。
export async function updateAnswer(
  answerId: string,
  actorId: string,
  actorRole: Role,
  content: string,
) {
  const existing = await prisma.answer.findUnique({
    where: { id: answerId },
    select: {
      id: true,
      authorId: true,
      deletedAt: true,
    },
  });

  if (!existing || existing.deletedAt) {
    throw new AppError("回答不存在", "NOT_FOUND", 404);
  }

  if (existing.authorId !== actorId && actorRole !== "ADMIN") {
    throw new AppError("无权限修改该回答", "FORBIDDEN", 403);
  }

  return prisma.answer.update({
    where: { id: answerId },
    data: { content },
    select: {
      id: true,
      content: true,
      updatedAt: true,
    },
  });
}

// 软删除回答。
export async function softDeleteAnswer(answerId: string, actorId: string, actorRole: Role) {
  const existing = await prisma.answer.findUnique({
    where: { id: answerId },
    select: {
      id: true,
      authorId: true,
      deletedAt: true,
    },
  });

  if (!existing) {
    throw new AppError("回答不存在", "NOT_FOUND", 404);
  }

  if (existing.authorId !== actorId && actorRole !== "ADMIN") {
    throw new AppError("无权限删除该回答", "FORBIDDEN", 403);
  }

  if (existing.deletedAt) {
    return { id: answerId, deleted: true };
  }

  await prisma.answer.update({
    where: { id: answerId },
    data: {
      deletedAt: new Date(),
      deletedById: actorId,
    },
  });

  return { id: answerId, deleted: true };
}
