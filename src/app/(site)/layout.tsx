import Link from "next/link";
import { NotificationLink } from "@/components/common/notification-link";
import { auth } from "@/lib/auth";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="app-shell">
      <header className="top-nav">
        <nav className="top-nav-links">
          <Link href="/">首页</Link>
          <Link href="/questions">问答</Link>
          <Link href="/activities">活动</Link>
          <Link href="/partners">搭子</Link>
          <Link href="/map">校园地图</Link>
          <Link href="/me">我的工作台</Link>
          <NotificationLink enabled={Boolean(session?.user)} />
          {session?.user?.role === "ADMIN" && <Link href="/admin">管理台</Link>}
        </nav>
        <div className="top-nav-user">
          {session?.user ? (
            <>
              <span>
                {session.user.name ?? session.user.email}（{session.user.role}）
              </span>
              <Link href="/api/auth/signout?callbackUrl=/">退出</Link>
            </>
          ) : (
            <Link href="/login?callbackUrl=/">登录</Link>
          )}
        </div>
      </header>
      {children}
    </div>
  );
}
