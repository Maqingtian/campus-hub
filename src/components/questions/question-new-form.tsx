"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";

type CreateQuestionResponse = {
  id: string;
};

export function QuestionNewForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(
    () => title.trim().length > 0 && content.trim().length > 0,
    [title, content],
  );

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const data = await requestApi<CreateQuestionResponse>("/api/questions", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });

      router.push(`/questions/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <h1 className="page-title">发布问题</h1>
      <p className="meta">问题标题建议明确到一个场景，便于其他同学快速回答。</p>
      <ErrorBanner message={error} />
      <form className="list" onSubmit={onSubmit}>
        <div className="list">
          <label htmlFor="title">标题</label>
          <input
            id="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="例如：校内哪间自习室晚上更安静？"
          />
        </div>
        <div className="list">
          <label htmlFor="content">内容</label>
          <textarea
            id="content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="描述具体背景、遇到的问题和你希望获得的建议"
          />
        </div>
        <div className="row">
          <button type="submit" disabled={submitting || !canSubmit}>
            {submitting ? "提交中..." : "提交"}
          </button>
        </div>
      </form>
    </main>
  );
}
