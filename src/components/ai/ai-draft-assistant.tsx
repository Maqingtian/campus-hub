"use client";

import { useMemo, useState } from "react";
import { MagicWand, Sparkle } from "@phosphor-icons/react";
import { requestApi } from "@/components/common/api";
import { ErrorBanner } from "@/components/common/error-banner";
import type { AiDraftResponse } from "@/types/ai";

type DraftMode = "question" | "activity" | "partner";

type AiDraftAssistantProps = {
  mode: DraftMode;
  current?: {
    title?: string;
    content?: string;
    location?: string;
    meetingPoint?: string;
    scheduleText?: string;
    contactNote?: string;
    tags?: string[];
  };
  disabled?: boolean;
  onApply: (draft: AiDraftResponse) => void;
};

const defaultPrompts: Record<DraftMode, string[]> = {
  question: [
    "帮我把这个问题收得更具体，标题和标签都更聚焦一些。",
    "把口语化提问整理成更容易收到有效回答的版本。",
  ],
  activity: [
    "帮我把活动亮点、安排和参与收益写完整一些。",
    "把这条活动文案整理得更像正式上线后的活动介绍。",
  ],
  partner: [
    "帮我把招募目标、时间安排和合作方式写清楚。",
    "把这条搭子招募改得更真实、更像同学发帖。",
  ],
};

function getPreviewTitle(mode: DraftMode) {
  if (mode === "question") {
    return "AI 提问草稿";
  }
  if (mode === "activity") {
    return "AI 活动草稿";
  }
  return "AI 招募草稿";
}

export function AiDraftAssistant({ mode, current, disabled = false, onApply }: AiDraftAssistantProps) {
  const [prompt, setPrompt] = useState(defaultPrompts[mode][0]);
  const [draft, setDraft] = useState<AiDraftResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const helperText = useMemo(() => {
    if (mode === "question") {
      return "适合补齐标题、正文和标签，让问题更聚焦。";
    }
    if (mode === "activity") {
      return "适合补齐活动目标、地点、时间节奏和参与收益。";
    }
    return "适合补齐招募目标、集合点、时间安排和联系方式。";
  }, [mode]);

  const onGenerate = async () => {
    if (!prompt.trim() || loading || disabled) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await requestApi<AiDraftResponse>("/api/ai/draft", {
        method: "POST",
        body: JSON.stringify({
          mode,
          prompt,
          current,
        }),
      });
      setDraft(result);
    } catch (generateError) {
      setError((generateError as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ai-draft-card">
      <div className="ai-section-head">
        <div className="dashboard-heading-with-icon">
          <Sparkle size={18} />
          <h2>AI 帮写</h2>
        </div>
        <p className="meta">{helperText}</p>
      </div>

      <ErrorBanner message={error} />

      <div className="ai-draft-grid">
        <div className="list">
          <label htmlFor={`aiDraftPrompt-${mode}`}>补充要求</label>
          <textarea
            id={`aiDraftPrompt-${mode}`}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="告诉 AI 你想突出什么、面向谁、语气如何。"
            disabled={disabled || loading}
          />
        </div>

        <div className="ai-quick-grid">
          {defaultPrompts[mode].map((item) => (
            <button
              key={item}
              type="button"
              className="secondary ai-quick-button"
              onClick={() => setPrompt(item)}
              disabled={disabled || loading}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="row">
          <button type="button" onClick={onGenerate} disabled={disabled || loading || prompt.trim().length === 0}>
            <MagicWand size={16} />
            {loading ? "生成中..." : "生成草稿"}
          </button>
        </div>
      </div>

      {draft ? (
        <div className="ai-draft-preview">
          <div className="ai-draft-preview-head">
            <strong>{getPreviewTitle(mode)}</strong>
            <button type="button" className="secondary" onClick={() => onApply(draft)} disabled={disabled}>
              应用到表单
            </button>
          </div>

          <div className="ai-draft-preview-body">
            <p>
              <strong>标题：</strong>
              {draft.title || "未生成"}
            </p>
            <p>
              <strong>正文：</strong>
              {draft.content || "未生成"}
            </p>

            {"tags" in draft && draft.tags.length > 0 ? (
              <p>
                <strong>标签：</strong>
                {draft.tags.map((item) => `#${item}`).join("、")}
              </p>
            ) : null}

            {"location" in draft && draft.location ? (
              <p>
                <strong>地点建议：</strong>
                {draft.location}
              </p>
            ) : null}

            {"meetingPoint" in draft && draft.meetingPoint ? (
              <p>
                <strong>集合点：</strong>
                {draft.meetingPoint}
              </p>
            ) : null}

            {"scheduleText" in draft && draft.scheduleText ? (
              <p>
                <strong>时间安排：</strong>
                {draft.scheduleText}
              </p>
            ) : null}

            {"contactNote" in draft && draft.contactNote ? (
              <p>
                <strong>联系说明：</strong>
                {draft.contactNote}
              </p>
            ) : null}

            {draft.tips.length > 0 ? (
              <ul className="ai-tip-list">
                {draft.tips.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
