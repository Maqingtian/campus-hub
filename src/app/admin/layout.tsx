import Link from "next/link";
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
    <section className="app-shell admin-console">
      <header className="admin-console-header">
        <div>
          <p className="meta">Campus Hub · Administrator Workspace</p>
          <h1 className="admin-console-title">管理中心</h1>
        </div>
        <Link href="/" className="admin-back-link">
          返回前台
        </Link>
      </header>
      <AdminNav />
      <div>{children}</div>
    </section>
  );
}
