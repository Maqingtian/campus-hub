import { redirect } from "next/navigation";
import { LoginPage } from "@/components/auth/login-page";
import { auth } from "@/lib/auth";
import { normalizeDisplayText } from "@/lib/text";

function getTestAccounts() {
  const adminEmails = new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0),
  );

  return [
    {
      name: normalizeDisplayText(process.env.TEST_USER_1_NAME, "测试学生一号"),
      email: process.env.TEST_USER_1_EMAIL ?? "student1@local.test",
    },
    {
      name: normalizeDisplayText(process.env.TEST_USER_2_NAME, "测试学生二号"),
      email: process.env.TEST_USER_2_EMAIL ?? "student2@local.test",
    },
    {
      name: normalizeDisplayText(process.env.TEST_ADMIN_NAME, "测试管理员"),
      email: process.env.TEST_ADMIN_EMAIL ?? "admin@local.test",
    },
  ]
    .filter((item) => item.email.trim().length > 0)
    .map((item) => ({
      ...item,
      isAdmin: adminEmails.has(item.email.trim().toLowerCase()),
    }));
}

export default async function LoginRoutePage() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/");
  }

  return <LoginPage testAccounts={getTestAccounts()} />;
}

