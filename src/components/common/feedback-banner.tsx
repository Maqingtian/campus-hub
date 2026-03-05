"use client";

type FeedbackType = "success" | "error" | "info";

type FeedbackBannerProps = {
  type: FeedbackType;
  message: string | null;
};

// 统一反馈组件，支持成功、失败和提示三种状态。
export function FeedbackBanner({ type, message }: FeedbackBannerProps) {
  if (!message) {
    return null;
  }

  return (
    <p className={`feedback-banner feedback-${type}`} role="status" aria-live="polite">
      {message}
    </p>
  );
}
