"use client";

import { useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiCommunityBriefResponse } from "@/types/ai";

export function CommunityBriefCard() {
  const [data, setData] = useState<AiCommunityBriefResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiCommunityBriefResponse>("/api/ai/community-brief");
      setData(result);
    } catch (generateError) {
      setError((generateError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="card ai-summary-card">
      <div className="section-head section-head-compact">
        <div className="dashboard-heading-with-icon">
          <Sparkles size={18} strokeWidth={2.1} />
          <h3>AI 社区速览</h3>
        </div>
        <button className="secondary" type="button" onClick={onGenerate} disabled={loading}>
          {loading ? "生成中..." : data ? "重新生成" : "生成速览"}
        </button>
      </div>

      <p className="meta">帮你把当前站内内容快速读一遍，再提炼成一段更好消化的摘要。</p>
      <ErrorBanner message={error} />

      {data ? (
        <div className="ai-summary-body">
          <div className="ai-summary-headline">
            <Bot size={16} strokeWidth={2.1} />
            <strong>{data.headline}</strong>
          </div>
          <p>{data.summary}</p>

          {data.highlights.length > 0 && (
            <div className="list">
              <p className="meta">值得留意</p>
              <ul className="ai-tip-list">
                {data.highlights.map((item) => (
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
        <p className="meta">点一下按钮，我会先把最近内容读一遍，再给你一版简短概览。</p>
      )}
    </article>
  );
}
