"use client";

import { FeedbackBanner } from "@/components/common/feedback-banner";

// 兼容历史调用，仅展示错误反馈。
export function ErrorBanner({ message }: { message: string | null }) {
  return <FeedbackBanner type="error" message={message} />;
}
