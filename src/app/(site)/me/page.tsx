import { WorkspacePage } from "@/components/workspace/workspace-page";
import { auth } from "@/lib/auth";

export default async function MePage() {
  const session = await auth();
  return <WorkspacePage initialLoggedIn={Boolean(session?.user?.id)} />;
}
