"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { formatDate, requestApi } from "@/components/common/api";

type SessionPayload = {
  user?: {
    id?: string;
    role?: string;
  };
} | null;

type QuestionDetail = {
  id: string;
  title: string;
  content: string;
  authorId: string;
  createdAt: string;
  author: {
    name: string | null;
    email: string | null;
  };
  answers: Array<{
    id: string;
    content: string;
    authorId: string;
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
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [questionEditing, setQuestionEditing] = useState(false);
  const [questionTitle, setQuestionTitle] = useState("");
  const [questionContent, setQuestionContent] = useState("");
  const [questionSaving, setQuestionSaving] = useState(false);

  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editingAnswerContent, setEditingAnswerContent] = useState("");
  const [answerSavingId, setAnswerSavingId] = useState<string | null>(null);

  const { feedback, showSuccess, showError, clearFeedback } = useFeedback();

  // 读取当前登录会话，用于控制前端编辑权限。
  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", {
        method: "GET",
        cache: "no-store",
      });
      const session = (await response.json()) as SessionPayload;
      setViewerId(session?.user?.id ?? null);
      setViewerRole(session?.user?.role ?? null);
    } catch {
      setViewerId(null);
      setViewerRole(null);
    }
  }, []);

  // 拉取问题详情，供首屏、提交后和编辑后复用。
  const load = useCallback(async () => {
    if (!id) {
      return;
    }

    setLoading(true);
    try {
      const detail = await requestApi<QuestionDetail>(`/api/questions/${id}`);
      setData(detail);
      setQuestionTitle(detail.title);
      setQuestionContent(detail.content);
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id, showError]);

  useEffect(() => {
    load().catch(() => undefined);
    loadSession().catch(() => undefined);
  }, [load, loadSession]);

  const answerCountText = useMemo(() => {
    if (!data) {
      return "回答 0 条";
    }
    return `回答 ${data.answers.length} 条`;
  }, [data]);

  const canEditQuestion = useMemo(() => {
    if (!data || !viewerId) {
      return false;
    }
    return data.authorId === viewerId || viewerRole === "ADMIN";
  }, [data, viewerId, viewerRole]);

  const canEditAnswer = (authorId: string) => {
    if (!viewerId) {
      return false;
    }
    return authorId === viewerId || viewerRole === "ADMIN";
  };

  const onSubmitAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!id || answer.trim().length === 0) {
      return;
    }

    setSubmitting(true);
    clearFeedback();

    try {
      await requestApi(`/api/questions/${id}/answers`, {
        method: "POST",
        body: JSON.stringify({ content: answer.trim() }),
      });
      setAnswer("");
      showSuccess("回答已发布");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const onSaveQuestion = async () => {
    if (!id) {
      return;
    }

    setQuestionSaving(true);
    clearFeedback();
    try {
      await requestApi(`/api/questions/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: questionTitle.trim(),
          content: questionContent.trim(),
        }),
      });
      setQuestionEditing(false);
      showSuccess("问题已更新");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setQuestionSaving(false);
    }
  };

  const onStartEditAnswer = (answerId: string, content: string) => {
    setEditingAnswerId(answerId);
    setEditingAnswerContent(content);
    clearFeedback();
  };

  const onSaveAnswer = async (answerId: string) => {
    setAnswerSavingId(answerId);
    clearFeedback();

    try {
      await requestApi(`/api/answers/${answerId}`, {
        method: "PATCH",
        body: JSON.stringify({ content: editingAnswerContent.trim() }),
      });
      setEditingAnswerId(null);
      setEditingAnswerContent("");
      showSuccess("回答已更新");
      await load();
    } catch (err) {
      showError((err as Error).message);
    } finally {
      setAnswerSavingId(null);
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

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {!loading && !data && (
        <StatePanel
          variant="empty"
          title="未找到对应问题"
          description="该问题可能已被删除，或你当前没有访问权限。"
          actionLabel="返回问题列表"
          actionHref="/questions"
        />
      )}

      {data && (
        <>
          {questionEditing ? (
            <section className="list">
              <h2>编辑问题</h2>
              <input
                value={questionTitle}
                onChange={(event) => setQuestionTitle(event.target.value)}
              />
              <textarea
                value={questionContent}
                onChange={(event) => setQuestionContent(event.target.value)}
              />
              <div className="row">
                <button
                  type="button"
                  onClick={onSaveQuestion}
                  disabled={
                    questionSaving ||
                    questionTitle.trim().length === 0 ||
                    questionContent.trim().length === 0
                  }
                >
                  {questionSaving ? "保存中..." : "保存问题"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setQuestionEditing(false);
                    setQuestionTitle(data.title);
                    setQuestionContent(data.content);
                  }}
                >
                  取消
                </button>
              </div>
            </section>
          ) : (
            <>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h1 className="page-title">{data.title}</h1>
                {canEditQuestion && (
                  <button className="secondary" type="button" onClick={() => setQuestionEditing(true)}>
                    编辑问题
                  </button>
                )}
              </div>
              <p>{data.content}</p>
            </>
          )}

          <p className="meta">
            发布者：{data.author.name ?? data.author.email ?? "匿名"} | {formatDate(data.createdAt)} |{" "}
            {answerCountText}
          </p>

          <section className="list">
            <h2>回答</h2>
            {data.answers.map((item) => {
              const isEditing = editingAnswerId === item.id;
              const canEdit = canEditAnswer(item.authorId);

              return (
                <article key={item.id} className="card">
                  {isEditing ? (
                    <>
                      <textarea
                        value={editingAnswerContent}
                        onChange={(event) => setEditingAnswerContent(event.target.value)}
                      />
                      <div className="row">
                        <button
                          type="button"
                          onClick={() => onSaveAnswer(item.id)}
                          disabled={
                            answerSavingId === item.id || editingAnswerContent.trim().length === 0
                          }
                        >
                          {answerSavingId === item.id ? "保存中..." : "保存回答"}
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            setEditingAnswerId(null);
                            setEditingAnswerContent("");
                          }}
                        >
                          取消
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <p>{item.content}</p>
                      {canEdit && (
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => onStartEditAnswer(item.id, item.content)}
                        >
                          编辑回答
                        </button>
                      )}
                    </div>
                  )}
                  <p className="meta">
                    {item.author.name ?? item.author.email ?? "匿名"} | {formatDate(item.createdAt)}
                  </p>
                </article>
              );
            })}
            {data.answers.length === 0 && <p>暂无回答。你可以先补充第一条回答。</p>}
          </section>

          <form className="list" onSubmit={onSubmitAnswer}>
            <h2>发布回答</h2>
            <p className="meta">发布回答需要先完成 GitHub 登录。</p>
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
