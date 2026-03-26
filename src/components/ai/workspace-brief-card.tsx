"use client";

import { useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiWorkspaceBriefResponse } from "@/types/ai";

export function WorkspaceBriefCard() {
  const [data, setData] = useState<AiWorkspaceBriefResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiWorkspaceBriefResponse>("/api/ai/workspace-brief");
      setData(result);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <article className="card ai-summary-card ai-summary-card-strong">
      <div className="section-head section-head-compact">
        <div className="dashboard-heading-with-icon">
          <Sparkles size={18} strokeWidth={2.1} />
          <h3>AI 工作台简报</h3>
        </div>
        <button className="secondary" type="button" onClick={onGenerate} disabled={loading}>
          {loading ? "生成中..." : data ? "重新生成" : "生成简报"}
        </button>
      </div>

      <p className="meta">把你的问题、活动、搭子和地点记录压缩成一份优先级摘要。</p>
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
              <p className="meta">优先处理</p>
              <ul className="ai-tip-list">
                {data.priorities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {data.actions.length > 0 && (
            <div className="list">
              <p className="meta">推荐动作</p>
              <ul className="ai-tip-list">
                {data.actions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="meta">点击按钮后生成个人工作台摘要，方便你优先处理高价值事项。</p>
      )}
    </article>
  );
}
