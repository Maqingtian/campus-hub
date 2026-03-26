"use client";

import { useState } from "react";
import { ChatCircleDots, MagicWand, Sparkle } from "@phosphor-icons/react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiAnswerDraftResponse, AiQuestionSummaryResponse } from "@/types/ai";

type QuestionIntelligenceCardProps = {
  questionId: string;
  answerValue: string;
  onApplyAnswerDraft: (content: string) => void;
};

const answerPrompts = [
  "帮我写一条真诚、具体、能直接帮到人的回答。",
  "从过来人的角度，给我一版更自然的建议。",
  "把语气收得更像同学之间的交流。",
];

export function QuestionIntelligenceCard({
  questionId,
  answerValue,
  onApplyAnswerDraft,
}: QuestionIntelligenceCardProps) {
  const [summary, setSummary] = useState<AiQuestionSummaryResponse | null>(null);
  const [draft, setDraft] = useState<AiAnswerDraftResponse | null>(null);
  const [draftPrompt, setDraftPrompt] = useState(answerPrompts[0]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerateSummary = async () => {
    setSummaryLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiQuestionSummaryResponse>(`/api/ai/questions/${questionId}/summary`);
      setSummary(result);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setSummaryLoading(false);
    }
  };

  const onGenerateAnswerDraft = async () => {
    setDraftLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiAnswerDraftResponse>(`/api/ai/questions/${questionId}/answer-draft`, {
        method: "POST",
        body: JSON.stringify({
          prompt: draftPrompt,
          current: answerValue,
        }),
      });
      setDraft(result);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setDraftLoading(false);
    }
  };

  return (
    <section className="ai-draft-card">
      <div className="ai-section-head">
        <div className="dashboard-heading-with-icon">
          <Sparkle size={18} />
          <h2>AI 问题助手</h2>
        </div>
        <p className="meta">先读懂这条问题，再决定回答重点和语气。</p>
      </div>

      <ErrorBanner message={error} />

      <div className="row">
        <button type="button" className="secondary" onClick={onGenerateSummary} disabled={summaryLoading}>
          <ChatCircleDots size={16} />
          {summaryLoading ? "分析中..." : summary ? "重新分析" : "分析问题"}
        </button>
      </div>

      {summary ? (
        <div className="ai-draft-preview">
          <div className="ai-summary-headline">
            <ChatCircleDots size={16} />
            <strong>{summary.headline}</strong>
          </div>
          <p>{summary.summary}</p>

          {summary.consensus.length > 0 ? (
            <div className="list">
              <p className="meta">现在比较明确的点</p>
              <ul className="ai-tip-list">
                {summary.consensus.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.pendingPoints.length > 0 ? (
            <div className="list">
              <p className="meta">还可以补充</p>
              <ul className="ai-tip-list">
                {summary.pendingPoints.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.suggestedActions.length > 0 ? (
            <div className="list">
              <p className="meta">建议这样接</p>
              <ul className="ai-tip-list">
                {summary.suggestedActions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="ai-draft-grid">
        <div className="list">
          <label htmlFor="questionAnswerDraftPrompt">回答方向</label>
          <textarea
            id="questionAnswerDraftPrompt"
            value={draftPrompt}
            onChange={(event) => setDraftPrompt(event.target.value)}
            placeholder="告诉 AI 你想从什么角度来回答。"
          />
        </div>

        <div className="ai-quick-grid">
          {answerPrompts.map((item) => (
            <button key={item} type="button" className="secondary ai-quick-button" onClick={() => setDraftPrompt(item)}>
              {item}
            </button>
          ))}
        </div>

        <div className="row">
          <button type="button" onClick={onGenerateAnswerDraft} disabled={draftLoading || draftPrompt.trim().length === 0}>
            <MagicWand size={16} />
            {draftLoading ? "生成中..." : "生成回答草稿"}
          </button>
        </div>
      </div>

      {draft ? (
        <div className="ai-draft-preview">
          <div className="ai-draft-preview-head">
            <strong>AI 回答草稿</strong>
            <button type="button" className="secondary" onClick={() => onApplyAnswerDraft(draft.content)}>
              放进回答框
            </button>
          </div>
          <p>{draft.content}</p>

          {draft.highlights.length > 0 ? (
            <div className="list">
              <p className="meta">这版回答的亮点</p>
              <ul className="ai-tip-list">
                {draft.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {draft.tips.length > 0 ? (
            <div className="list">
              <p className="meta">还可以再补一点</p>
              <ul className="ai-tip-list">
                {draft.tips.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
