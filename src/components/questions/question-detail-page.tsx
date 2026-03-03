"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ErrorBanner } from "@/components/common/error-banner";
import { formatDate, requestApi } from "@/components/common/api";

type QuestionDetail = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: {
    name: string | null;
    email: string | null;
  };
  answers: Array<{
    id: string;
    content: string;
    createdAt: string;
    author: {
      name: string | null;
      email: string | null;
    };
  }>;
};

export function QuestionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<QuestionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // 按问题 ID 拉取详情，供首屏和提交后刷新共用。
  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    try {
      const detail = await requestApi<QuestionDetail>(`/api/questions/${id}`);
      setData(detail);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const answerCountText = useMemo(() => {
    if (!data) {
      return "回答 0 条";
    }
    return `回答 ${data.answers.length} 条`;
  }, [data]);

  const onSubmitAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || answer.trim().length === 0) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await requestApi(`/api/questions/${id}/answers`, {
        method: "POST",
        body: JSON.stringify({ content: answer.trim() }),
      });
      setAnswer("");
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <Link href="/questions">返回问题列表</Link>
        <button className="secondary" type="button" onClick={load} disabled={loading}>
          {loading ? "刷新中..." : "刷新"}
        </button>
      </div>
      <ErrorBanner message={error} />

      {!loading && !data && <p>未找到对应问题，可能已删除或无访问权限。</p>}

      {data && (
        <>
          <h1 className="page-title">{data.title}</h1>
          <p>{data.content}</p>
          <p className="meta">
            发布者：{data.author.name ?? data.author.email ?? "匿名"} | {formatDate(data.createdAt)} |{" "}
            {answerCountText}
          </p>

          <section className="list">
            <h2>回答</h2>
            {data.answers.map((item) => (
              <article key={item.id} className="card">
                <p>{item.content}</p>
                <p className="meta">
                  {item.author.name ?? item.author.email ?? "匿名"} | {formatDate(item.createdAt)}
                </p>
              </article>
            ))}
            {data.answers.length === 0 && <p>暂无回答。你可以先补充第一条回答。</p>}
          </section>

          <form className="list" onSubmit={onSubmitAnswer}>
            <h2>发布回答</h2>
            <p className="meta">发布回答需要完成 GitHub 登录。</p>
            <textarea
              id="answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="请输入你的回答"
            />
            <div className="row">
              <button type="submit" disabled={submitting || answer.trim().length === 0}>
                {submitting ? "提交中..." : "提交回答"}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
