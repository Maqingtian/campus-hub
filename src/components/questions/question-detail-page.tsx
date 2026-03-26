"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Clock3, PenSquare, RefreshCw, Tags, UserRound } from "lucide-react";
import { useParams } from "next/navigation";
import { AiPresenceBanner } from "@/components/ai/ai-presence-banner";
import { QuestionIntelligenceCard } from "@/components/ai/question-intelligence-card";
import { formatDate, requestApi } from "@/components/common/api";
import { DetailSpotlight } from "@/components/common/detail-spotlight";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { QuestionTagEditor } from "@/components/questions/question-tag-editor";
import { QuestionTagList } from "@/components/questions/question-tag-list";
import { campusMedia } from "@/constants/campus-media";
import { slugifyQuestionTag } from "@/lib/question-tags";

type SessionPayload = {
  user?: {
    id?: string;
    role?: string;
  };
} | null;

type QuestionTag = {
  id: string;
  name: string;
  slug: string;
};

type QuestionTagOption = QuestionTag & {
  usageCount: number;
};

type QuestionDetail = {
  id: string;
  title: string;
  content: string;
  authorId: string;
  createdAt: string;
  tags: QuestionTag[];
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

function summarizeText(value: string, limit = 110) {
  if (value.length <= limit) {
    return value;
  }
  return `${value.slice(0, limit).trim()}...`;
}

export function QuestionDetailPage() {
  const params = useParams<{ id: string }>();
  const questionId = params.id;
  const [data, setData] = useState<QuestionDetail | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [viewerRole, setViewerRole] = useState<string | null>(null);
  const [availableTags, setAvailableTags] = useState<QuestionTagOption[]>([]);
  const [loading, setLoading] = useState(false);

  const [answer, setAnswer] = useState("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  const [questionEditing, setQuestionEditing] = useState(false);
  const [questionTitle, setQuestionTitle] = useState("");
  const [questionContent, setQuestionContent] = useState("");
  const [questionTags, setQuestionTags] = useState<string[]>([]);
  const [questionTagInput, setQuestionTagInput] = useState("");
  const [savingQuestion, setSavingQuestion] = useState(false);

  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null);
  const [editingAnswerContent, setEditingAnswerContent] = useState("");
  const [savingAnswerId, setSavingAnswerId] = useState<string | null>(null);

  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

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

  const loadTags = useCallback(async () => {
    try {
      const tags = await requestApi<QuestionTagOption[]>("/api/questions/tags");
      setAvailableTags(tags);
    } catch {
      setAvailableTags([]);
    }
  }, []);

  const load = useCallback(async () => {
    if (!questionId) {
      return;
    }

    setLoading(true);
    clearFeedback();

    try {
      const detail = await requestApi<QuestionDetail>(`/api/questions/${questionId}`);
      setData(detail);
      setQuestionTitle(detail.title);
      setQuestionContent(detail.content);
      setQuestionTags(detail.tags.map((item) => item.name));
      setQuestionTagInput("");
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [clearFeedback, questionId, showError]);

  useEffect(() => {
    load().catch(() => undefined);
    loadSession().catch(() => undefined);
    loadTags().catch(() => undefined);
  }, [load, loadSession, loadTags]);

  const canEditQuestion = useMemo(() => {
    if (!data || !viewerId) {
      return false;
    }
    return data.authorId === viewerId || viewerRole === "ADMIN";
  }, [data, viewerId, viewerRole]);

  const canEditAnswer = useCallback(
    (authorId: string) => {
      if (!viewerId) {
        return false;
      }
      return authorId === viewerId || viewerRole === "ADMIN";
    },
    [viewerId, viewerRole],
  );

  const authorLabel = useMemo(
    () => data?.author.name ?? data?.author.email ?? "匿名用户",
    [data?.author.email, data?.author.name],
  );

  const answerCountText = useMemo(() => `${data?.answers.length ?? 0} 条回答`, [data?.answers.length]);

  const addQuestionTag = (rawValue: string) => {
    const value = rawValue.trim().normalize("NFKC");
    const slug = slugifyQuestionTag(value);

    if (!value || !slug) {
      setQuestionTagInput("");
      return;
    }

    if (value.length > 16) {
      showError("单个标签不能超过 16 个字。");
      return;
    }

    if (questionTags.some((item) => slugifyQuestionTag(item) === slug)) {
      setQuestionTagInput("");
      return;
    }

    if (questionTags.length >= 5) {
      showError("最多只能添加 5 个标签。");
      return;
    }

    setQuestionTags((current) => [...current, value]);
    setQuestionTagInput("");
    clearFeedback();
  };

  const removeQuestionTag = (value: string) => {
    setQuestionTags((current) => current.filter((item) => item !== value));
    clearFeedback();
  };

  const onSubmitAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!questionId || answer.trim().length === 0) {
      return;
    }

    setSubmittingAnswer(true);
    clearFeedback();

    try {
      await requestApi(`/api/questions/${questionId}/answers`, {
        method: "POST",
        body: JSON.stringify({ content: answer.trim() }),
      });
      setAnswer("");
      showSuccess("回答已发布。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const onSaveQuestion = async () => {
    if (!questionId) {
      return;
    }

    setSavingQuestion(true);
    clearFeedback();

    try {
      await requestApi(`/api/questions/${questionId}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: questionTitle.trim(),
          content: questionContent.trim(),
          tags: questionTags,
        }),
      });
      setQuestionEditing(false);
      showSuccess("问题已更新。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSavingQuestion(false);
    }
  };

  const onStartEditAnswer = (answerId: string, content: string) => {
    setEditingAnswerId(answerId);
    setEditingAnswerContent(content);
    clearFeedback();
  };

  const onSaveAnswer = async (answerId: string) => {
    if (!editingAnswerContent.trim()) {
      return;
    }

    setSavingAnswerId(answerId);
    clearFeedback();

    try {
      await requestApi(`/api/answers/${answerId}`, {
        method: "PATCH",
        body: JSON.stringify({ content: editingAnswerContent.trim() }),
      });
      setEditingAnswerId(null);
      setEditingAnswerContent("");
      showSuccess("回答已更新。");
      await load();
    } catch (error) {
      showError((error as Error).message);
    } finally {
      setSavingAnswerId(null);
    }
  };

  const resetQuestionEditor = () => {
    if (!data) {
      return;
    }

    setQuestionEditing(false);
    setQuestionTitle(data.title);
    setQuestionContent(data.content);
    setQuestionTags(data.tags.map((item) => item.name));
    setQuestionTagInput("");
  };

  return (
    <main className="page-panel">
      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      {loading && !data ? (
        <StatePanel
          variant="loading"
          title="正在加载问题详情"
          description="正在读取正文、标签和回答。"
        />
      ) : null}

      {!loading && !data ? (
        <StatePanel
          variant="empty"
          title="没有找到这条问题"
          description="它可能已经被删除，或者你当前没有访问权限。"
          actionLabel="返回问题列表"
          actionHref="/questions"
        />
      ) : null}

      {data ? (
        <>
          <DetailSpotlight
            eyebrow="问题详情"
            title={data.title}
            description={summarizeText(data.content)}
            imageSrc={campusMedia.questionDetail.imageSrc}
            imageAlt={campusMedia.questionDetail.imageAlt}
            chips={[`${data.tags.length} 个标签`, answerCountText, formatDate(data.createdAt)]}
            stats={[
              { label: "回答", value: data.answers.length },
              { label: "标签", value: data.tags.length },
              { label: "发布者", value: authorLabel },
            ]}
            actions={
              <>
                <Link href="/questions" className="inline-link">
                  <ArrowLeft size={16} strokeWidth={2.1} />
                  返回列表
                </Link>
                <button className="secondary" type="button" onClick={() => void load()} disabled={loading}>
                  <RefreshCw size={16} strokeWidth={2.1} />
                  {loading ? "刷新中..." : "刷新"}
                </button>
                {canEditQuestion ? (
                  <button className="secondary" type="button" onClick={() => setQuestionEditing(true)}>
                    <PenSquare size={16} strokeWidth={2.1} />
                    编辑问题
                  </button>
                ) : null}
              </>
            }
          />

          <section className="detail-page-grid">
            <div className="detail-main-stack">
              {questionEditing ? (
                <section className="form-surface form-surface-muted">
                  <div className="form-surface-head">
                    <div>
                      <h2>编辑问题</h2>
                      <p className="meta">把标题、正文和标签整理好，再一起保存。</p>
                    </div>
                  </div>

                  <div className="field-stack">
                    <label htmlFor="questionTitle">标题</label>
                    <input
                      id="questionTitle"
                      value={questionTitle}
                      onChange={(event) => setQuestionTitle(event.target.value)}
                    />
                  </div>

                  <div className="field-stack">
                    <label htmlFor="questionContent">正文</label>
                    <textarea
                      id="questionContent"
                      value={questionContent}
                      onChange={(event) => setQuestionContent(event.target.value)}
                    />
                  </div>

                  <QuestionTagEditor
                    availableTags={availableTags}
                    selectedTags={questionTags}
                    tagInput={questionTagInput}
                    onTagInputChange={setQuestionTagInput}
                    onAddTag={addQuestionTag}
                    onRemoveTag={removeQuestionTag}
                    disabled={savingQuestion}
                  />

                  <div className="row">
                    <button
                      type="button"
                      onClick={onSaveQuestion}
                      disabled={
                        savingQuestion ||
                        questionTitle.trim().length === 0 ||
                        questionContent.trim().length === 0
                      }
                    >
                      {savingQuestion ? "保存中..." : "保存问题"}
                    </button>
                    <button type="button" className="secondary" onClick={resetQuestionEditor}>
                      取消
                    </button>
                  </div>
                </section>
              ) : (
                <section className="detail-section-card">
                  <div className="detail-section-head">
                    <div>
                      <h2>问题正文</h2>
                      <p className="meta">
                        {authorLabel} · {formatDate(data.createdAt)}
                      </p>
                    </div>
                    <span className="collection-badge">{answerCountText}</span>
                  </div>
                  <QuestionTagList tags={data.tags} />
                  <div className="detail-body">
                    <p className="detail-rich-text">{data.content}</p>
                  </div>
                </section>
              )}

              <AiPresenceBanner
                title="AI 已接住这条讨论"
                description="它会先帮你理清重点，再生成一版更自然的回答草稿。"
                bullets={["先提炼讨论重点", "提示还可以补什么", "一键生成回答草稿"]}
                actionHref="/ai"
                actionLabel="打开 AI 助手"
              />

              <QuestionIntelligenceCard questionId={data.id} answerValue={answer} onApplyAnswerDraft={setAnswer} />

              <form className="detail-composer-card" onSubmit={onSubmitAnswer}>
                <div className="detail-section-head">
                  <div>
                    <h2>发布回答</h2>
                    <p className="meta">尽量直接、具体，优先给出能马上用上的建议。</p>
                  </div>
                </div>
                <textarea
                  id="answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="写下你的回答..."
                />
                <div className="row">
                  <button type="submit" disabled={submittingAnswer || answer.trim().length === 0}>
                    {submittingAnswer ? "提交中..." : "提交回答"}
                  </button>
                </div>
              </form>

              <section className="detail-section-card">
                <div className="detail-section-head">
                  <div>
                    <h2>回答列表</h2>
                    <p className="meta">按发布时间展示这条问题下的交流内容。</p>
                  </div>
                </div>

                {data.answers.length > 0 ? (
                  <div className="detail-answer-list">
                    {data.answers.map((item) => {
                      const isEditing = editingAnswerId === item.id;
                      const canEdit = canEditAnswer(item.authorId);
                      const answerAuthor = item.author.name ?? item.author.email ?? "匿名用户";

                      return (
                        <article key={item.id} className="detail-answer-card">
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
                                  disabled={savingAnswerId === item.id || editingAnswerContent.trim().length === 0}
                                >
                                  {savingAnswerId === item.id ? "保存中..." : "保存回答"}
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
                            <>
                              <div className="detail-answer-header">
                                <div className="detail-answer-meta">
                                  <strong>{answerAuthor}</strong>
                                  <span className="meta">{formatDate(item.createdAt)}</span>
                                </div>
                                {canEdit ? (
                                  <button
                                    type="button"
                                    className="secondary"
                                    onClick={() => onStartEditAnswer(item.id, item.content)}
                                  >
                                    编辑回答
                                  </button>
                                ) : null}
                              </div>
                              <p className="detail-answer-content">{item.content}</p>
                            </>
                          )}
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <StatePanel
                    variant="empty"
                    title="这条问题还没有回答"
                    description="你可以先让 AI 生成一版草稿，再按自己的经验补充后发布。"
                  />
                )}
              </section>
            </div>

            <aside className="detail-side-stack">
              <section className="detail-sidebar-card">
                <div className="dashboard-heading-with-icon">
                  <UserRound size={18} strokeWidth={2.1} />
                  <h3>快速了解</h3>
                </div>
                <div className="detail-mini-list">
                  <div className="detail-mini-item">
                    <span>发布者</span>
                    <strong>{authorLabel}</strong>
                    <p>当前问题的原始发布账号。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>发布时间</span>
                    <strong>{formatDate(data.createdAt)}</strong>
                    <p>可以顺手判断这条讨论是否还在持续更新。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>回答数量</span>
                    <strong>{answerCountText}</strong>
                    <p>回答越多，越适合先看别人已经聊到了哪里。</p>
                  </div>
                </div>
              </section>

              <section className="detail-sidebar-card">
                <div className="dashboard-heading-with-icon">
                  <Tags size={18} strokeWidth={2.1} />
                  <h3>标签与阅读建议</h3>
                </div>
                {data.tags.length > 0 ? <QuestionTagList tags={data.tags} /> : null}
                <div className="detail-mini-list">
                  <div className="detail-mini-item">
                    <span>提问提醒</span>
                    <strong>背景越完整，回答越具体</strong>
                    <p>如果后面有新信息，优先补到正文里，会比只留在评论里更清楚。</p>
                  </div>
                  <div className="detail-mini-item">
                    <span>回答提醒</span>
                    <strong>先给方案，再补经验</strong>
                    <p>校园社区更适合直接、能落地的建议，而不是泛泛而谈。</p>
                  </div>
                </div>
              </section>

              <section className="detail-sidebar-card">
                <div className="dashboard-heading-with-icon">
                  <Clock3 size={18} strokeWidth={2.1} />
                  <h3>当前情况</h3>
                </div>
                <div className="detail-progress-grid">
                  <article className="detail-progress-card">
                    <span>问题</span>
                    <strong>已发布</strong>
                  </article>
                  <article className="detail-progress-card">
                    <span>回答数</span>
                    <strong>{data.answers.length}</strong>
                  </article>
                  <article className="detail-progress-card">
                    <span>标签数</span>
                    <strong>{data.tags.length}</strong>
                  </article>
                </div>
              </section>
            </aside>
          </section>
        </>
      ) : null}
    </main>
  );
}
