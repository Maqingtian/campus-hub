import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/common/site-header";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="app-shell">
      <SiteHeader
        viewer={
          session?.user
            ? {
                name: session.user.name ?? null,
                email: session.user.email ?? null,
                role: session.user.role ?? null,
              }
            : null
        }
      >
        {children}
      </SiteHeader>
    </div>
  );
}
