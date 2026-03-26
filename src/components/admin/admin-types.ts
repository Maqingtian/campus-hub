export type AdminOverviewResponse = {
  questions: Array<{
    id: string;
    title: string;
    createdAt: string;
    deletedAt: string | null;
    author: {
      id: string;
      name: string | null;
      email: string | null;
    };
    deletedBy: {
      id: string;
      name: string | null;
      email: string | null;
    } | null;
  }>;
  answers: Array<{
    id: string;
    content: string;
    createdAt: string;
    deletedAt: string | null;
    question: {
      id: string;
      title: string;
    };
    author: {
      id: string;
      name: string | null;
      email: string | null;
    };
    deletedBy: {
      id: string;
      name: string | null;
      email: string | null;
    } | null;
  }>;
  activities: Array<{
    id: string;
    title: string;
    startAt: string;
    endAt: string;
    isHidden: boolean;
    hiddenAt: string | null;
    organizer: {
      id: string;
      name: string | null;
      email: string | null;
    };
    hiddenBy: {
      id: string;
      name: string | null;
      email: string | null;
    } | null;
  }>;
  users: Array<{
    id: string;
    name: string | null;
    email: string | null;
    role: "USER" | "ADMIN";
    emailVerifiedAt: string | null;
    emailNotificationsEnabled: boolean;
    createdAt: string;
    localCredential: {
      passwordUpdatedAt: string;
    } | null;
  }>;
  logs: Array<{
    id: string;
    action: string;
    targetType: string;
    targetId: string;
    detail: unknown;
    createdAt: string;
    actor: {
      id: string;
      name: string | null;
      email: string | null;
    };
  }>;
};

export function getDisplayUserName(user: { name: string | null; email: string | null } | null) {
  if (!user) {
    return "未知用户";
  }

  return user.name ?? user.email ?? "匿名";
}
