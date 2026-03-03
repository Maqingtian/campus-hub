"use client";

import { useMemo } from "react";

// 统一展示错误信息区域。
export function ErrorBanner({ message }: { message: string | null }) {
  const visible = useMemo(() => Boolean(message), [message]);

  if (!visible) {
    return null;
  }

  return <p className="error-text">{message}</p>;
}
