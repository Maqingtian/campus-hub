import { redirect } from "next/navigation";
import { LoginPage } from "@/components/auth/login-page";
import { auth } from "@/lib/auth";
import { normalizeDisplayText } from "@/lib/text";
import { listUserSecuritySummariesByEmails } from "@/lib/services/users";

async function getLoginShortcutAccounts() {
  if (process.env.SHOW_DEV_LOGIN_ACCOUNTS !== "true") {
    return [];
  }

  const adminEmails = new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item.length > 0),
  );

  const configuredAccounts = [
    {
      name: process.env.TEST_USER_1_NAME ?? "",
      email: process.env.TEST_USER_1_EMAIL ?? "",
      password: process.env.TEST_USER_1_PASSWORD ?? "",
    },
    {
      name: process.env.TEST_USER_2_NAME ?? "",
      email: process.env.TEST_USER_2_EMAIL ?? "",
      password: process.env.TEST_USER_2_PASSWORD ?? "",
    },
    {
      name: process.env.TEST_ADMIN_NAME ?? "",
      email: process.env.TEST_ADMIN_EMAIL ?? "",
      password: process.env.TEST_ADMIN_PASSWORD ?? "",
    },
  ]
    .map((item) => ({
      ...item,
      email: item.email.trim(),
      password: item.password.trim(),
    }))
    .filter((item) => item.email.length > 0 && item.password.length > 0);

  if (configuredAccounts.length === 0) {
    return [];
  }

  const summaries = await listUserSecuritySummariesByEmails({
    emails: configuredAccounts.map((item) => item.email),
  });
  const summaryMap = new Map(
    summaries
      .filter((item) => item.email)
      .map((item) => [
        item.email!.trim().toLowerCase(),
        {
          emailVerifiedAt: item.emailVerifiedAt,
          hasPasswordLogin: Boolean(item.localCredential),
        },
      ]),
  );

  return configuredAccounts.map((item) => {
    const summary = summaryMap.get(item.email.toLowerCase());
    const fallbackName = item.email.split("@")[0] || "联调账号";

    return {
      ...item,
      name: normalizeDisplayText(item.name, fallbackName),
      isAdmin: adminEmails.has(item.email.toLowerCase()),
      emailVerified: Boolean(summary?.emailVerifiedAt),
      hasPasswordLogin: Boolean(summary?.hasPasswordLogin),
    };
  });
}

export default async function LoginRoutePage() {
  const session = await auth();

  if (session?.user?.id) {
    redirect("/");
  }

  return <LoginPage testAccounts={await getLoginShortcutAccounts()} />;
}
