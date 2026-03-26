"use client";

import { useEffect, useState } from "react";
import { Bot, MapPinned } from "lucide-react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiMapPlaceSummaryResponse } from "@/types/ai";

type MapPlaceSummaryCardProps = {
  placeId: string;
  placeTitle: string;
  reviewCount: number;
};

export function MapPlaceSummaryCard({ placeId, placeTitle, reviewCount }: MapPlaceSummaryCardProps) {
  const [data, setData] = useState<AiMapPlaceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, [placeId]);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiMapPlaceSummaryResponse>(`/api/ai/map-summary/${placeId}`);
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
          <MapPinned size={18} strokeWidth={2.1} />
          <h3>AI 点评摘要</h3>
        </div>
        <button className="secondary" type="button" onClick={onGenerate} disabled={loading || reviewCount === 0}>
          {loading ? "生成中..." : data ? "重新生成" : "生成摘要"}
        </button>
      </div>

      <p className="meta">从当前地点的推荐、避雷和评分中提炼可读结论。</p>
      <ErrorBanner message={error} />

      {data ? (
        <div className="ai-summary-body">
          <div className="ai-summary-headline">
            <Bot size={16} strokeWidth={2.1} />
            <strong>{data.headline}</strong>
          </div>
          <p>{data.summary}</p>

          {data.positives.length > 0 && (
            <div className="list">
              <p className="meta">优点</p>
              <ul className="ai-tip-list">
                {data.positives.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {data.cautions.length > 0 && (
            <div className="list">
              <p className="meta">注意事项</p>
              <ul className="ai-tip-list">
                {data.cautions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {data.fitFor.length > 0 && (
            <div className="list">
              <p className="meta">适合人群</p>
              <ul className="ai-tip-list">
                {data.fitFor.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <p className="meta">
          {reviewCount > 0
            ? `当前地点《${placeTitle}》已有 ${reviewCount} 条评价，可生成摘要。`
            : "当前地点还没有评价，暂时无法生成摘要。"}
        </p>
      )}
    </article>
  );
}
