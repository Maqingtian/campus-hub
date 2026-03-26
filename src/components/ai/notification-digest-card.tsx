"use client";

import { useState } from "react";
import { BellRing, Bot } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiNotificationDigestResponse } from "@/types/ai";

export function NotificationDigestCard() {
  const [data, setData] = useState<AiNotificationDigestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiNotificationDigestResponse>("/api/ai/notifications/digest");
      setData(result);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="card ai-summary-card">
      <div className="section-head section-head-compact">
        <div className="dashboard-heading-with-icon">
          <BellRing size={18} strokeWidth={2.1} />
          <h3>AI 通知速览</h3>
        </div>
        <button className="secondary" type="button" onClick={onGenerate} disabled={loading}>
          {loading ? "生成中..." : data ? "重新生成" : "生成速览"}
        </button>
      </div>

      <p className="meta">先把分散的提醒拎成一页，让你更快知道哪些消息值得先看。</p>
      <ErrorBanner message={error} />

      {data ? (
        <div className="ai-summary-body">
          <div className="ai-summary-headline">
            <Bot size={16} strokeWidth={2.1} />
            <strong>{data.headline}</strong>
          </div>
          <p>{data.summary}</p>

          {data.priorities.length > 0 && (
            <div className="list">
              <p className="meta">先看这些</p>
              <ul className="ai-tip-list">
                {data.priorities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {data.actions.length > 0 && (
            <div className="list">
              <p className="meta">接下来可以做</p>
              <ul className="ai-tip-list">
                {data.actions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="meta">点一下按钮，我会先读一遍通知，再帮你提炼出重点。</p>
      )}
    </article>
  );
}
