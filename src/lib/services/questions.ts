import type { Prisma, Role } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { normalizeQuestionTags, slugifyQuestionTag } from "@/lib/question-tags";

export type ListQuestionsInput = {
  page: number;
  pageSize: number;
  tag?: string;
};

export type QuestionTagSummary = {
  id: string;
  name: string;
  slug: string;
};

// 统一提取标签结构，避免列表、详情和编辑接口出现不同返回格式。
function mapQuestionTags(
  items: Array<{
    tag: {
      id: string;
      name: string;
      slug: string;
    };
  }>,
) {
  return items.map((item) => item.tag);
}

// 在事务内保证标签存在，并按用户输入顺序返回标签记录。
async function ensureQuestionTags(tx: Prisma.TransactionClient, values: string[]) {
  const normalizedTags = normalizeQuestionTags(values);

  if (normalizedTags.length === 0) {
    return [] as QuestionTagSummary[];
  }

  const slugList = normalizedTags.map((item) => item.slug);

  const existingTags = await tx.tag.findMany({
    where: {
      slug: {
        in: slugList,
      },
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  const existingSlugSet = new Set(existingTags.map((item) => item.slug));
  const missingTags = normalizedTags.filter((item) => !existingSlugSet.has(item.slug));

  if (missingTags.length > 0) {
    await tx.tag.createMany({
      data: missingTags.map((item) => ({
        name: item.name,
        slug: item.slug,
      })),
      skipDuplicates: true,
    });
  }

  const resolvedTags =
    missingTags.length > 0
      ? await tx.tag.findMany({
          where: {
            slug: {
              in: slugList,
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
          },
        })
      : existingTags;

  const tagMap = new Map(resolvedTags.map((item) => [item.slug, item]));

  return normalizedTags
    .map((item) => tagMap.get(item.slug) ?? null)
    .filter((item): item is QuestionTagSummary => Boolean(item));
}

// 返回标签目录与已使用次数，便于列表筛选和发帖推荐。
export async function listQuestionTags() {
  const items = await prisma.tag.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      questionTags: {
        where: {
          question: {
            deletedAt: null,
          },
        },
        select: {
          questionId: true,
        },
      },
    },
  });

  return items
    .map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      usageCount: item.questionTags.length,
    }))
    .sort((left, right) => {
      if (right.usageCount !== left.usageCount) {
        return right.usageCount - left.usageCount;
      }
      return left.name.localeCompare(right.name, "zh-CN");
    });
}

// 分页查询问题列表，仅返回未软删除数据，并支持按标签筛选。
export async function listQuestions(input: ListQuestionsInput) {
  const { page, pageSize } = input;
  const skip = (page - 1) * pageSize;
  const tagSlug = input.tag ? slugifyQuestionTag(input.tag) : undefined;

  const where: Prisma.QuestionWhereInput = {
    deletedAt: null,
    ...(tagSlug
      ? {
          questionTags: {
            some: {
              tag: {
                slug: tagSlug,
              },
            },
          },
        }
      : {}),
  };

  const [total, items] = await prisma.$transaction([
    prisma.question.count({ where }),
    prisma.question.findMany({
      where,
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
        questionTags: {
          select: {
            tag: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        _count: {
          select: {
            answers: {
              where: {
                deletedAt: null,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    total,
    page,
    pageSize,
    items: items.map((item) => ({
      id: item.id,
      title: item.title,
      content: item.content,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      authorId: item.authorId,
      author: item.author,
      tags: mapQuestionTags(item.questionTags),
      answerCount: item._count.answers,
    })),
  };
}

// 查询问题详情并附带未删除回答与标签。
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
      questionTags: {
        select: {
          tag: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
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

  return {
    ...question,
    tags: mapQuestionTags(question.questionTags),
  };
}

// 创建问题，并同步保存标签关系。
export async function createQuestion(
  authorId: string,
  title: string,
  content: string,
  tags: string[],
) {
  return prisma.$transaction(async (tx) => {
    const resolvedTags = await ensureQuestionTags(tx, tags);

    const created = await tx.question.create({
      data: {
        authorId,
        title,
        content,
        questionTags:
          resolvedTags.length > 0
            ? {
                create: resolvedTags.map((item) => ({
                  tagId: item.id,
                })),
              }
            : undefined,
      },
      select: {
        id: true,
        title: true,
        content: true,
        authorId: true,
        createdAt: true,
        updatedAt: true,
        questionTags: {
          select: {
            tag: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    return {
      ...created,
      tags: mapQuestionTags(created.questionTags),
    };
  });
}

// 更新问题，并在提供 tags 时同步标签集合，仅作者或管理员可执行。
export async function updateQuestion(
  questionId: string,
  actorId: string,
  actorRole: Role,
  payload: {
    title?: string;
    content?: string;
    tags?: string[];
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

  return prisma.$transaction(async (tx) => {
    if (payload.tags !== undefined) {
      const resolvedTags = await ensureQuestionTags(tx, payload.tags);

      await tx.questionTag.deleteMany({
        where: { questionId },
      });

      if (resolvedTags.length > 0) {
        await tx.questionTag.createMany({
          data: resolvedTags.map((item) => ({
            questionId,
            tagId: item.id,
          })),
          skipDuplicates: true,
        });
      }
    }

    const updated = await tx.question.update({
      where: { id: questionId },
      data: {
        title: payload.title,
        content: payload.content,
      },
      select: {
        id: true,
        title: true,
        content: true,
        updatedAt: true,
        questionTags: {
          select: {
            tag: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    return {
      ...updated,
      tags: mapQuestionTags(updated.questionTags),
    };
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
