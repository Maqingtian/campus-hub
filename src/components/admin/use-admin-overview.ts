"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { requestApi } from "@/components/common/api";
import { useFeedback } from "@/components/common/use-feedback";
import type { AdminOverviewResponse } from "@/components/admin/admin-types";

export function useAdminOverview() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [processingKey, setProcessingKey] = useState<string | null>(null);
  const { feedback, showSuccess, showError, clearFeedback } = useFeedback();

  // 读取管理台总览数据，作为各子页面统一数据源。
  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);
      try {
        const result = await requestApi<AdminOverviewResponse>("/api/admin/overview");
        setData(result);

        if (showRefreshNotice) {
          showSuccess("管理台数据已刷新");
        }
      } catch (error) {
        showError((error as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [showError, showSuccess],
  );

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const activeQuestions = useMemo(
    () => (data?.questions ?? []).filter((item) => item.deletedAt === null),
    [data?.questions],
  );
  const deletedQuestions = useMemo(
    () => (data?.questions ?? []).filter((item) => item.deletedAt !== null),
    [data?.questions],
  );

  const activeAnswers = useMemo(
    () => (data?.answers ?? []).filter((item) => item.deletedAt === null),
    [data?.answers],
  );
  const deletedAnswers = useMemo(
    () => (data?.answers ?? []).filter((item) => item.deletedAt !== null),
    [data?.answers],
  );

  const visibleActivities = useMemo(
    () => (data?.activities ?? []).filter((item) => !item.isHidden),
    [data?.activities],
  );
  const hiddenActivities = useMemo(
    () => (data?.activities ?? []).filter((item) => item.isHidden),
    [data?.activities],
  );

  const onDeleteQuestion = async (id: string) => {
    setProcessingKey(`question:${id}`);
    clearFeedback();

    try {
      await requestApi(`/api/admin/questions/${id}/delete`, { method: "POST" });
      showSuccess("问题已软删除");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingKey(null);
    }
  };

  const onDeleteAnswer = async (id: string) => {
    setProcessingKey(`answer:${id}`);
    clearFeedback();

    try {
      await requestApi(`/api/admin/answers/${id}/delete`, { method: "POST" });
      showSuccess("回答已软删除");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingKey(null);
    }
  };

  const onToggleActivityVisibility = async (id: string, isHidden: boolean) => {
    setProcessingKey(`activity:${id}`);
    clearFeedback();

    try {
      await requestApi(`/api/admin/activities/${id}/visibility`, {
        method: "PATCH",
        body: JSON.stringify({ isHidden: !isHidden }),
      });
      showSuccess(isHidden ? "活动已恢复可见" : "活动已隐藏");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setProcessingKey(null);
    }
  };

  return {
    data,
    loading,
    feedback,
    processingKey,
    load,
    activeQuestions,
    deletedQuestions,
    activeAnswers,
    deletedAnswers,
    visibleActivities,
    hiddenActivities,
    onDeleteQuestion,
    onDeleteAnswer,
    onToggleActivityVisibility,
  };
}
