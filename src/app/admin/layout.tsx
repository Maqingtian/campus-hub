import Link from "next/link";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { auth } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  if (session.user.role !== "ADMIN") {
    redirect("/forbidden?from=/admin");
  }

  return (
    <section className="app-shell admin-console admin-shell">
      <header className="admin-console-header admin-console-header-modern">
        <div>
          <p className="admin-console-kicker">
            <ShieldCheck size={16} strokeWidth={2.1} />
            管理员空间
          </p>
          <h1 className="admin-console-title">内容与记录中心</h1>
          <p className="meta">在这里处理内容、查看记录，也能顺手确认账号和系统状态。</p>
        </div>
        <div className="admin-console-actions">
          <span className="viewer-role">{session.user.name ?? session.user.email ?? "管理员账号"}</span>
          <Link href="/" className="admin-back-link">
            <ChevronLeft size={16} strokeWidth={2.1} />
            返回前台
          </Link>
        </div>
      </header>
      <AdminNav />
      <div>{children}</div>
    </section>
  );
}
