import type { Role } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export type ListQuestionsInput = {
  page: number;
  pageSize: number;
};

// 分页查询问题列表，仅返回未软删除数据。
export async function listQuestions(input: ListQuestionsInput) {
  const { page, pageSize } = input;
  const skip = (page - 1) * pageSize;

  const [total, items] = await prisma.$transaction([
    prisma.question.count({ where: { deletedAt: null } }),
    prisma.question.findMany({
      where: { deletedAt: null },
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        authorId: true,
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
      },
    }),
  ]);

  const ids = items.map((item) => item.id);
  const answerStats =
    ids.length === 0
      ? []
      : await prisma.answer.groupBy({
          by: ["questionId"],
          where: {
            questionId: { in: ids },
            deletedAt: null,
          },
          _count: {
            _all: true,
          },
        });

  const answerCountMap = new Map(answerStats.map((item) => [item.questionId, item._count._all]));

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => ({
      ...item,
      answerCount: answerCountMap.get(item.id) ?? 0,
    })),
  };
}

// 查询问题详情并附带未删除回答。
export async function getQuestionDetail(questionId: string) {
  const question = await prisma.question.findFirst({
    where: {
      id: questionId,
      deletedAt: null,
    },
    select: {
      id: true,
      title: true,
      content: true,
      createdAt: true,
      updatedAt: true,
      authorId: true,
      author: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
        },
      },
      answers: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          content: true,
          authorId: true,
          createdAt: true,
          updatedAt: true,
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      },
    },
  });

  if (!question) {
    throw new AppError("问题不存在", "NOT_FOUND", 404);
  }

  return question;
}

// 创建问题。
export async function createQuestion(authorId: string, title: string, content: string) {
  return prisma.question.create({
    data: {
      authorId,
      title,
      content,
    },
    select: {
      id: true,
      title: true,
      content: true,
      authorId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

// 更新问题，仅作者或管理员可执行。
export async function updateQuestion(
  questionId: string,
  actorId: string,
  actorRole: Role,
  payload: {
    title?: string;
    content?: string;
  },
) {
  const existing = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, authorId: true, deletedAt: true },
  });

  if (!existing || existing.deletedAt) {
    throw new AppError("问题不存在", "NOT_FOUND", 404);
  }

  if (existing.authorId !== actorId && actorRole !== "ADMIN") {
    throw new AppError("无权限修改该问题", "FORBIDDEN", 403);
  }

  return prisma.question.update({
    where: { id: questionId },
    data: payload,
    select: {
      id: true,
      title: true,
      content: true,
      updatedAt: true,
    },
  });
}

// 软删除问题，并同步软删除该问题下未删除的回答。
export async function softDeleteQuestion(questionId: string, actorId: string, actorRole: Role) {
  const existing = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, authorId: true, deletedAt: true },
  });

  if (!existing) {
    throw new AppError("问题不存在", "NOT_FOUND", 404);
  }

  if (existing.authorId !== actorId && actorRole !== "ADMIN") {
    throw new AppError("无权限删除该问题", "FORBIDDEN", 403);
  }

  if (existing.deletedAt) {
    return { id: questionId, deleted: true };
  }

  await prisma.$transaction(async (tx) => {
    const deletedAt = new Date();

    await tx.question.update({
      where: { id: questionId },
      data: {
        deletedAt,
        deletedById: actorId,
      },
    });

    await tx.answer.updateMany({
      where: {
        questionId,
        deletedAt: null,
      },
      data: {
        deletedAt,
        deletedById: actorId,
      },
    });
  });

  return { id: questionId, deleted: true };
}
