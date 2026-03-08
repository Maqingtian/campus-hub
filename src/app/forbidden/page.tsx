import Link from "next/link";
import { StatePanel } from "@/components/common/state-panel";

export default function ForbiddenPage() {
  return (
    <main className="access-shell">
      <section className="access-card">
        <h1 className="page-title">访问受限</h1>
        <StatePanel
          variant="forbidden"
          title="当前账号无权访问该页面"
          description="管理台与管理接口仅管理员可访问。请切换管理员账号，或返回前台继续使用其他功能。"
          actions={
            <>
              <Link href="/">返回首页</Link>
              <Link href="/login?callbackUrl=/admin">切换账号</Link>
            </>
          }
        />
      </section>
    </main>
  );
}
