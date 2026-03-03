"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";

function toIso(localDateTime: string) {
  return new Date(localDateTime).toISOString();
}

export function ActivityNewForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [capacity, setCapacity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const timeValid = useMemo(() => {
    if (!startAt || !endAt) {
      return false;
    }
    return new Date(endAt).getTime() > new Date(startAt).getTime();
  }, [endAt, startAt]);

  const canSubmit = useMemo(
    () =>
      title.trim().length > 0 &&
      content.trim().length > 0 &&
      location.trim().length > 0 &&
      timeValid,
    [content, location, timeValid, title],
  );

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await requestApi("/api/activities", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          location: location.trim(),
          startAt: toIso(startAt),
          endAt: toIso(endAt),
          capacity: capacity ? Number(capacity) : undefined,
        }),
      });

      router.push("/activities");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <h1 className="page-title">发布活动</h1>
      <p className="meta">发布活动需要完成 GitHub 登录。活动时间按本地时间填写，后端统一以 UTC 存储。</p>
      <ErrorBanner message={error} />
      <form className="list" onSubmit={onSubmit}>
        <label htmlFor="title">标题</label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="例如：周三晚算法刷题自习"
        />

        <label htmlFor="content">内容</label>
        <textarea
          id="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="说明活动目标、参与人群、注意事项"
        />

        <label htmlFor="location">地点</label>
        <input
          id="location"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="例如：图书馆 302"
        />

        <label htmlFor="startAt">开始时间</label>
        <input
          id="startAt"
          type="datetime-local"
          value={startAt}
          onChange={(event) => setStartAt(event.target.value)}
        />

        <label htmlFor="endAt">结束时间</label>
        <input
          id="endAt"
          type="datetime-local"
          value={endAt}
          onChange={(event) => setEndAt(event.target.value)}
        />
        {!timeValid && startAt && endAt && <p className="error-text">结束时间必须晚于开始时间。</p>}

        <label htmlFor="capacity">人数上限（可选）</label>
        <input
          id="capacity"
          type="number"
          min={1}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          placeholder="不填表示不限人数"
        />

        <div className="row">
          <button type="submit" disabled={submitting || !canSubmit}>
            {submitting ? "提交中..." : "提交"}
          </button>
        </div>
      </form>
    </main>
  );
}
