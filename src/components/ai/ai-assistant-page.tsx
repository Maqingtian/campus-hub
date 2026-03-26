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
    "结合当前站内内容，帮我看看今天最值得先做什么。",
    "最近校园里哪些话题更热，适合继续关注？",
    "如果我想更快融入社区，应该先从哪些入口开始？",
  ];

  if (focus === "questions") {
    return [
      "帮我找出现在最值得先回答的问题。",
      "根据当前标签，推荐几个值得继续聊的话题。",
      "从提问质量来看，哪些信息还可以补得更清楚？",
    ];
  }

  if (focus === "activities") {
    return [
      "根据当前活动安排，帮我看看哪些活动更值得先关注。",
      "如果想让活动页更热闹一些，下一批活动适合补什么方向？",
      "哪些活动信息还可以写得更清楚，方便大家报名？",
    ];
  }

  if (focus === "partners") {
    return [
      "根据当前搭子需求，帮我看看哪些方向最值得继续发。",
      "如果我想重点发展快递代取和学习辅导，需求该怎么写更清楚？",
      "从现在的申请情况看，哪些需求最需要尽快处理？",
    ];
  }

  if (focus === "map") {
    return [
      "根据当前地图内容，帮我整理下一批值得补充的地点。",
      "校园地图里还有哪些服务点最值得补上？",
      "如果想让地图更好用，现在最该补哪类信息？",
    ];
  }

  if (focus === "notifications") {
    return [
      "请把我现在最要紧的提醒整理成一份待办。",
      "如果想让通知更清爽一点，现在最适合怎么调？",
      "帮我看看哪些消息可以晚点再看。",
    ];
  }

  if (focus === "workspace") {
    return [
      "根据我的工作台内容，帮我排一下今天先做什么。",
      "如果我现在只有半小时，最适合先处理哪几件事？",
      "把我的待办压缩成一个更容易执行的顺序。",
    ];
  }

  return generic;
}

function getFocusDescription(focus: string | null) {
  if (!focus) {
    return "你可以直接问我下一步做什么、看什么，或者让帮你先理一遍。";
  }

  return `我会优先结合 ${getFocusLabel(focus)} 的内容来回答。`;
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
      content: "我是 Campus Hub 的 AI 助手。你可以直接问我接下来先做什么，或者让我先帮你理一遍。",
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
            {focus ? `${getFocusLabel(focus)}已接入` : "全站内容已接入"}
          </span>
          <h1 className="page-title">AI 助手</h1>
          <p className="meta">{getFocusDescription(focus)}</p>
        </div>
        <div className="ai-status-card">
          <p className="ai-status-label">当前模型</p>
          <strong>{status?.model ?? "deepseek-chat"}</strong>
          <p className="meta">
            {status?.enabled ? "可以直接开始提问。" : "AI 服务暂时不可用。"}
          </p>
        </div>
      </section>

      <ErrorBanner message={error} />

      <section className="ai-shell">
        <div className="ai-chat-card">
          <div className="ai-section-head">
            <div className="dashboard-heading-with-icon">
              <Bot size={18} />
              <h2>开始聊聊</h2>
            </div>
            <p className="meta">适合问下一步、看重点，或者先让 AI 帮你捋一遍。</p>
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
                <p>正在整理内容并生成回复...</p>
              </article>
            ) : null}
          </div>

          <form className="ai-composer" onSubmit={onAsk}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="例如：根据当前搭子需求，告诉我先看哪几条更合适。"
              disabled={loading}
            />
            <div className="ai-composer-actions">
              <button type="submit" disabled={loading || input.trim().length === 0}>
                <SendHorizonal size={16} />
                {loading ? "生成中..." : "发送给 AI"}
              </button>
            </div>
          </form>
        </div>

        <aside className="ai-side-panel">
          <section className="dashboard-highlight-card">
            <div className="dashboard-heading-with-icon">
              <Sparkles size={18} />
              <h2>快捷提问</h2>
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
              <h2>当前参考内容</h2>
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
              <p className="meta">发起一次对话后，这里会显示 AI 当前参考的内容规模。</p>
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
              <p className="meta">AI 回答后，这里会给你几条顺手就能继续追问的方向。</p>
            )}
          </section>
        </aside>
      </section>
    </main>
  );
}
