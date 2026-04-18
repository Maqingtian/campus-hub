"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Bot, SendHorizonal, Sparkles, WandSparkles } from "lucide-react";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";
import type { AiChatHistoryItem, AiChatResponse, AiStatus } from "@/types/ai";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function getFocusLabel(focus: string | null) {
  if (focus === "questions") {
    return "问答";
  }
  if (focus === "activities") {
    return "活动";
  }
  if (focus === "partners") {
    return "搭子";
  }
  if (focus === "map") {
    return "地图";
  }
  if (focus === "notifications") {
    return "通知";
  }
  if (focus === "workspace") {
    return "工作台";
  }
  if (focus === "admin") {
    return "管理台";
  }
  if (focus === "auth") {
    return "账号";
  }
  if (focus === "dashboard") {
    return "首页";
  }
  return "全站";
}

function getQuickPrompts(focus: string | null) {
  const generic = [
    "今天该看哪些内容",
    "最近有哪些新问题和新活动",
    "刚进站里，先去哪个入口",
  ];

  if (focus === "questions") {
    return [
      "哪些问题还没有回复",
      "按标签列出最近讨论多的问题",
      "哪些提问信息还没写全",
    ];
  }

  if (focus === "activities") {
    return [
      "哪些活动还在报名",
      "列出这周开始且报名较多的活动",
      "哪些活动信息还没写完整",
    ];
  }

  if (focus === "partners") {
    return [
      "哪些帖子申请多还没处理完",
      "快递代取和学习辅导最近多不多",
      "哪些帖子现在最该处理",
    ];
  }

  if (focus === "map") {
    return [
      "哪些地点的说明还不够",
      "最近补了哪些新地点和评价",
      "地图里还缺哪类地点",
    ];
  }

  if (focus === "notifications") {
    return [
      "最近哪些通知最要紧",
      "哪些消息可以晚点看",
      "把通知整理成待办",
    ];
  }

  if (focus === "workspace") {
    return [
      "今天先处理什么",
      "半小时内先做哪几件事",
      "把待办按顺序列出来",
    ];
  }

  return generic;
}

function getFocusDescription(focus: string | null) {
  if (!focus) {
    return "可提问问题、活动、搭子、通知和待办。";
  }

  return `回答会优先参考 ${getFocusLabel(focus)} 页面的相关内容。`;
}

export function AiAssistantPage() {
  const searchParams = useSearchParams();
  const focus = searchParams.get("focus");
  const promptFromQuery = searchParams.get("prompt")?.trim() ?? "";
  const shouldAutoSeed = searchParams.get("auto") === "1";
  const seededPromptKey = `${focus ?? "global"}:${shouldAutoSeed ? "auto" : "manual"}:${promptFromQuery}`;
  const lastSeedRef = useRef<string | null>(null);

  const [status, setStatus] = useState<AiStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "可直接提问，也可以点下面的快捷问题开始。",
    },
  ]);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [contextDigest, setContextDigest] = useState<AiChatResponse["contextDigest"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const quickPrompts = useMemo(() => getQuickPrompts(focus), [focus]);
  const history = useMemo<AiChatHistoryItem[]>(
    () =>
      messages
        .filter((item) => item.role === "user" || item.role === "assistant")
        .slice(-8)
        .map((item) => ({
          role: item.role,
          content: item.content,
        })),
    [messages],
  );

  useEffect(() => {
    requestApi<AiStatus>("/api/ai/status")
      .then(setStatus)
      .catch((loadError: Error) => setError(loadError.message));
  }, []);

  const submitPrompt = useCallback(
    async (nextMessage: string, historySnapshot: AiChatHistoryItem[]) => {
      if (!nextMessage || loading) {
        return;
      }

      setLoading(true);
      setError(null);
      setSuggestions([]);
      setMessages((current) => [...current, { role: "user", content: nextMessage }]);
      setInput("");

      try {
        const result = await requestApi<AiChatResponse>("/api/ai/chat", {
          method: "POST",
          body: JSON.stringify({
            message: nextMessage,
            history: historySnapshot,
          }),
        });

        setMessages((current) => [...current, { role: "assistant", content: result.reply }]);
        setSuggestions(result.suggestions);
        setContextDigest(result.contextDigest);
      } catch (submitError) {
        const message = (submitError as Error).message;
        setError(message);
        setMessages((current) => {
          const next = [...current];
          const last = next[next.length - 1];
          if (last?.role === "user" && last.content === nextMessage) {
            next.pop();
          }
          return next;
        });
        setInput(nextMessage);
      } finally {
        setLoading(false);
      }
    },
    [loading],
  );

  useEffect(() => {
    if (!promptFromQuery) {
      return;
    }

    if (lastSeedRef.current === seededPromptKey) {
      return;
    }

    lastSeedRef.current = seededPromptKey;

    if (shouldAutoSeed) {
      void submitPrompt(promptFromQuery, history);
      return;
    }

    setInput(promptFromQuery);
  }, [history, promptFromQuery, seededPromptKey, shouldAutoSeed, submitPrompt]);

  const onAsk = async (event?: FormEvent<HTMLFormElement>, customPrompt?: string) => {
    event?.preventDefault();
    const nextMessage = (customPrompt ?? input).trim();

    if (!nextMessage) {
      return;
    }

    await submitPrompt(nextMessage, history);
  };

  return (
    <main className="page-panel ai-page">
      <section className="ai-hero">
        <div className="ai-hero-copy">
          <span className="viewer-role viewer-role-neutral">
            <Sparkles size={14} strokeWidth={2.1} />
            {focus ? `${getFocusLabel(focus)}内容已接入` : "全站内容已接入"}
          </span>
          <h1 className="page-title">AI 助手</h1>
          <p className="meta">{getFocusDescription(focus)}</p>
        </div>
        <div className="ai-status-card">
          <p className="ai-status-label">当前模型</p>
          <strong>{status?.model ?? "deepseek-chat"}</strong>
          <p className="meta">{status?.enabled ? "现在可以直接提问。" : "AI 服务暂时不可用。"}</p>
        </div>
      </section>

      <ErrorBanner message={error} />

      <section className="ai-shell">
        <div className="ai-chat-card">
          <div className="ai-section-head">
            <div className="dashboard-heading-with-icon">
              <Bot size={18} />
              <h2>对话</h2>
            </div>
            <p className="meta">可直接提问，也可用下面的快捷问题起步。</p>
          </div>

          <div className="ai-message-list">
            {messages.map((item, index) => (
              <article
                key={`${item.role}-${index}`}
                className={item.role === "assistant" ? "ai-message ai-message-assistant" : "ai-message ai-message-user"}
              >
                <span className="ai-message-role">{item.role === "assistant" ? "AI 助手" : "我"}</span>
                <p>{item.content}</p>
              </article>
            ))}
            {loading ? (
              <article className="ai-message ai-message-assistant">
                <span className="ai-message-role">AI 助手</span>
                <p>正在生成回复...</p>
              </article>
            ) : null}
          </div>

          <form className="ai-composer" onSubmit={onAsk}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="例如：把最近的搭子申请按紧急程度列出来"
              disabled={loading}
            />
            <div className="ai-composer-actions">
              <button type="submit" disabled={loading || input.trim().length === 0}>
                <SendHorizonal size={16} />
                {loading ? "生成中..." : "发送"}
              </button>
            </div>
          </form>
        </div>

        <aside className="ai-side-panel">
          <section className="dashboard-highlight-card">
            <div className="dashboard-heading-with-icon">
              <Sparkles size={18} />
              <h2>快捷问题</h2>
            </div>
            <div className="ai-quick-grid">
              {quickPrompts.map((item) => (
                <button key={item} type="button" className="secondary ai-quick-button" onClick={() => void onAsk(undefined, item)}>
                  {item}
                </button>
              ))}
            </div>
          </section>

          <section className="dashboard-highlight-card">
            <div className="dashboard-heading-with-icon">
              <WandSparkles size={18} />
              <h2>参考范围</h2>
            </div>
            {contextDigest ? (
              <div className="ai-context-grid">
                <div className="ai-context-item">
                  <strong>{contextDigest.questionCount}</strong>
                  <span>问题</span>
                </div>
                <div className="ai-context-item">
                  <strong>{contextDigest.activityCount}</strong>
                  <span>活动</span>
                </div>
                <div className="ai-context-item">
                  <strong>{contextDigest.partnerCount}</strong>
                  <span>搭子</span>
                </div>
                <div className="ai-context-item">
                  <strong>{contextDigest.mapPlaceCount}</strong>
                  <span>地点</span>
                </div>
              </div>
            ) : (
              <p className="meta">提问后，这里会显示本次回答参考的内容数量。</p>
            )}
          </section>

          <section className="dashboard-highlight-card">
            <div className="dashboard-heading-with-icon">
              <Bot size={18} />
              <h2>接着问</h2>
            </div>
            {suggestions.length > 0 ? (
              <div className="ai-quick-grid">
                {suggestions.map((item) => (
                  <button key={item} type="button" className="secondary ai-quick-button" onClick={() => void onAsk(undefined, item)}>
                    {item}
                  </button>
                ))}
              </div>
            ) : (
              <p className="meta">回复生成后，这里会给出几条可继续追问的方向。</p>
            )}
          </section>
        </aside>
      </section>
    </main>
  );
}
