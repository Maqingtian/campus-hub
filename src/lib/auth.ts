import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import CredentialsProvider from "next-auth/providers/credentials";
import GitHubProvider from "next-auth/providers/github";
import { prisma } from "@/lib/prisma";
import { normalizeDisplayText } from "@/lib/text";
import {
  getUserRoleById,
  markUserEmailVerifiedByEmail,
  syncUserRoleByEmail,
  upsertLocalTestUser,
  verifyEmailPasswordUser,
} from "@/lib/services/users";

type LocalTestAccount = {
  email: string;
  name: string;
  password: string;
};

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

// 测试账号默认仅在开发环境启用，可通过环境变量显式控制。
function isTestLoginEnabled() {
  const fallback = process.env.NODE_ENV === "production" ? "false" : "true";
  const raw = (process.env.TEST_LOGIN_ENABLED ?? fallback).trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes";
}

// 读取本地测试账号配置，用于无法使用 GitHub 登录时联调。
function getLocalTestAccounts(): LocalTestAccount[] {
  const rawAccounts: LocalTestAccount[] = [
    {
      email: process.env.TEST_USER_1_EMAIL ?? "student1@local.test",
      name: normalizeDisplayText(process.env.TEST_USER_1_NAME, "测试学生一号"),
      password: process.env.TEST_USER_1_PASSWORD ?? "Pass@123456",
    },
    {
      email: process.env.TEST_USER_2_EMAIL ?? "student2@local.test",
      name: normalizeDisplayText(process.env.TEST_USER_2_NAME, "测试学生二号"),
      password: process.env.TEST_USER_2_PASSWORD ?? "Pass@123456",
    },
    {
      email: process.env.TEST_ADMIN_EMAIL ?? "admin@local.test",
      name: normalizeDisplayText(process.env.TEST_ADMIN_NAME, "测试管理员"),
      password: process.env.TEST_ADMIN_PASSWORD ?? "Admin@123456",
    },
  ];

  const accountMap = new Map<string, LocalTestAccount>();

  for (const item of rawAccounts) {
    const normalized = {
      email: normalizeEmail(item.email),
      name: item.name.trim(),
      password: item.password,
    };

    if (normalized.email.length === 0 || normalized.password.length === 0) {
      continue;
    }

    // 相同邮箱只保留最后一条配置，便于通过环境变量覆盖默认值。
    accountMap.set(normalized.email, normalized);
  }

  return Array.from(accountMap.values()).map((item) => ({
    email: item.email,
    name: item.name,
    password: item.password,
  }));
}

const authProviders: NextAuthOptions["providers"] = [
  GitHubProvider({
    clientId: process.env.GITHUB_ID ?? "",
    clientSecret: process.env.GITHUB_SECRET ?? "",
  }),
  CredentialsProvider({
    name: "邮箱登录",
    credentials: {
      email: { label: "邮箱", type: "text", placeholder: "student1@local.test" },
      password: { label: "密码", type: "password" },
    },
    async authorize(credentials) {
      const email = normalizeEmail(credentials?.email ?? "");
      const password = credentials?.password ?? "";

      if (!email || !password) {
        throw new Error("请输入邮箱和密码");
      }

      const emailUser = await verifyEmailPasswordUser(email, password);
      if (emailUser) {
        return {
          id: emailUser.id,
          name: emailUser.name,
          email: emailUser.email,
        };
      }

      if (!isTestLoginEnabled()) {
        throw new Error("邮箱或密码错误");
      }

      const account = getLocalTestAccounts().find(
        (item) => item.email === email && item.password === password,
      );

      if (!account) {
        throw new Error("邮箱或密码错误");
      }

      const user = await upsertLocalTestUser({
        email: account.email,
        name: account.name,
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
      };
    },
  }),
];

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: authProviders,
  callbacks: {
    // 在登录阶段按 ADMIN_EMAILS 同步用户角色。
    async signIn({ user, account }) {
      await syncUserRoleByEmail(user.email);
      if (account?.provider === "github") {
        await markUserEmailVerifiedByEmail(user.email);
      }
      return true;
    },

    // 将数据库角色写入 JWT，便于后续鉴权读取。
    async jwt({ token, user }) {
      const userId = (user?.id as string | undefined) ?? token.sub;

      if (userId) {
        const role = await getUserRoleById(userId);
        token.role = role ?? "USER";
      }

      return token;
    },

    // 将用户 id 与角色暴露给会话。
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role ?? "USER";
      }

      return session;
    },
  },
};

// 在服务端统一获取会话，供页面和 API Route 调用。
export function auth() {
  return getServerSession(authOptions);
}
