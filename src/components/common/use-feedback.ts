"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type FeedbackType = "success" | "error" | "info";

export type FeedbackState = {
  type: FeedbackType;
  message: string;
} | null;

// 管理页面统一反馈状态，支持自动清除。
export function useFeedback(autoHideMs = 2600) {
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFeedback = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setFeedback(null);
  }, []);

  const showFeedback = useCallback(
    (type: FeedbackType, message: string, keep = false) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      setFeedback({ type, message });

      if (!keep) {
        timerRef.current = setTimeout(() => {
          setFeedback(null);
          timerRef.current = null;
        }, autoHideMs);
      }
    },
    [autoHideMs],
  );

  const showSuccess = useCallback(
    (message: string) => {
      showFeedback("success", message);
    },
    [showFeedback],
  );

  const showError = useCallback(
    (message: string) => {
      showFeedback("error", message, true);
    },
    [showFeedback],
  );

  const showInfo = useCallback(
    (message: string) => {
      showFeedback("info", message);
    },
    [showFeedback],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return {
    feedback,
    showSuccess,
    showError,
    showInfo,
    clearFeedback,
  };
}
