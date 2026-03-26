import { redirect } from "next/navigation";
import { RegisterPage } from "@/components/auth/register-page";
import { auth } from "@/lib/auth";

export default async function RegisterRoutePage() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/");
  }

  return <RegisterPage />;
}
