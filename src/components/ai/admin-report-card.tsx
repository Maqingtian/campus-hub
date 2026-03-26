"use client";

import { useState } from "react";
import { Bot, ShieldCheck } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiAdminReportResponse } from "@/types/ai";

function getRiskLabel(value: AiAdminReportResponse["riskLevel"]) {
  if (value === "HIGH") {
    return "高风险";
  }
  if (value === "MEDIUM") {
    return "中风险";
  }
  return "低风险";
}

export function AdminReportCard() {
  const [data, setData] = useState<AiAdminReportResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiAdminReportResponse>("/api/ai/admin-report");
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
          <ShieldCheck size={18} strokeWidth={2.1} />
          <h3>AI 管理摘要</h3>
        </div>
        <button className="secondary" type="button" onClick={onGenerate} disabled={loading}>
          {loading ? "生成中..." : data ? "重新生成" : "生成摘要"}
        </button>
      </div>

      <p className="meta">把最近的删改、隐藏、审计和账号状态整理成一版更容易过目的摘要。</p>
      <ErrorBanner message={error} />

      {data ? (
        <div className="ai-summary-body">
          <div className="ai-summary-headline">
            <Bot size={16} strokeWidth={2.1} />
            <strong>{data.headline}</strong>
            <span className={`type-badge ${data.riskLevel === "HIGH" ? "type-badge-system" : "type-badge-map"}`}>
              {getRiskLabel(data.riskLevel)}
            </span>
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
              <p className="meta">建议处理</p>
              <ul className="ai-tip-list">
                {data.actions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="meta">点一下按钮，我会先把最近内容过一遍，再生成一版简短摘要。</p>
      )}
    </article>
  );
}
