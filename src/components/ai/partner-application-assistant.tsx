"use client";

import { useState } from "react";
import { MagicWand, Sparkle, UsersThree } from "@phosphor-icons/react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiPartnerApplicationDraftResponse } from "@/types/ai";

type PartnerApplicationAssistantProps = {
  postId: string;
  currentMessage: string;
  onApplyDraft: (message: string) => void;
};

const defaultPrompts = [
  "帮我写一段真诚、简洁的申请备注，突出时间稳定和配合度。",
  "从学习搭子的角度写得更具体一些。",
  "写得更像真实同学沟通，不要模板化。",
];

export function PartnerApplicationAssistant({
  postId,
  currentMessage,
  onApplyDraft,
}: PartnerApplicationAssistantProps) {
  const [prompt, setPrompt] = useState(defaultPrompts[0]);
  const [draft, setDraft] = useState<AiPartnerApplicationDraftResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiPartnerApplicationDraftResponse>(`/api/ai/partners/${postId}/application-draft`, {
        method: "POST",
        body: JSON.stringify({
          prompt,
          current: currentMessage,
        }),
      });
      setDraft(result);
    } catch (loadError) {
      setError((loadError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-draft-card">
      <div className="ai-section-head">
        <div className="dashboard-heading-with-icon">
          <Sparkle size={18} />
          <h2>AI 申请备注帮写</h2>
        </div>
        <p className="meta">把申请理由写得更具体，也更像真实同学之间的沟通。</p>
      </div>

      <ErrorBanner message={error} />

      <div className="ai-draft-grid">
        <div className="list">
          <label htmlFor="partnerApplicationPrompt">补充要求</label>
          <textarea
            id="partnerApplicationPrompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="告诉 AI 你想强调的时间、目标、经验或配合方式。"
          />
        </div>

        <div className="ai-quick-grid">
          {defaultPrompts.map((item) => (
            <button key={item} type="button" className="secondary ai-quick-button" onClick={() => setPrompt(item)}>
              {item}
            </button>
          ))}
        </div>

        <div className="row">
          <button type="button" onClick={onGenerate} disabled={loading || prompt.trim().length === 0}>
            <MagicWand size={16} />
            {loading ? "生成中..." : "生成申请备注"}
          </button>
        </div>
      </div>

      {draft ? (
        <div className="ai-draft-preview">
          <div className="ai-draft-preview-head">
            <strong>AI 申请草稿</strong>
            <button type="button" className="secondary" onClick={() => onApplyDraft(draft.message)}>
              应用到备注框
            </button>
          </div>
          <p>{draft.message}</p>

          {draft.highlights.length > 0 ? (
            <div className="list">
              <p className="meta">亮点</p>
              <ul className="ai-tip-list">
                {draft.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {draft.tips.length > 0 ? (
            <div className="list">
              <p className="meta">补充建议</p>
              <ul className="ai-tip-list">
                {draft.tips.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="ai-mini-note">
            <UsersThree size={16} />
            <span>建议再手动补一遍自己的时间稳定性和合作方式。</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
