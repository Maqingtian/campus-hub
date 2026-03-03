import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { getUserRoleById, syncUserRoleByEmail } from "@/lib/services/users";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
  },
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID ?? "",
      clientSecret: process.env.GITHUB_SECRET ?? "",
    }),
  ],
  callbacks: {
    // 在登录阶段按 ADMIN_EMAILS 同步用户角色。
    async signIn({ user }) {
      await syncUserRoleByEmail(user.email);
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
