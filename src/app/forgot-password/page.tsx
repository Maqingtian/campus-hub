import { Suspense } from "react";
import { ForgotPasswordPage } from "@/components/auth/forgot-password-page";

export default function ForgotPasswordRoutePage() {
  return (
    <Suspense>
      <ForgotPasswordPage />
    </Suspense>
  );
}
