"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Lightbulb, MessageSquareText, Sparkles, Tags } from "lucide-react";
import { useRouter } from "next/navigation";
import { AiDraftAssistant } from "@/components/ai/ai-draft-assistant";
import { requestApi } from "@/components/common/api";
import { CreationStudio } from "@/components/common/creation-studio";
import { ErrorBanner } from "@/components/common/error-banner";
import { QuestionTagEditor } from "@/components/questions/question-tag-editor";
import { campusMedia } from "@/constants/campus-media";
import { slugifyQuestionTag } from "@/lib/question-tags";
import type { AiDraftResponse } from "@/types/ai";

type CreateQuestionResponse = {
  id: string;
};

type QuestionTagOption = {
  id: string;
  name: string;
  slug: string;
  usageCount: number;
};

export function QuestionNewForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<QuestionTagOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    requestApi<QuestionTagOption[]>("/api/questions/tags")
      .then(setAvailableTags)
      .catch(() => setAvailableTags([]));
  }, []);

  const canSubmit = useMemo(() => title.trim().length > 0 && content.trim().length > 0, [title, content]);

  const addTag = (rawValue: string) => {
    const value = rawValue.trim().normalize("NFKC");
    const slug = slugifyQuestionTag(value);

    if (!value || !slug) {
      setTagInput("");
      return;
    }

    if (value.length > 16) {
      setError("单个标签不能超过 16 个字。");
      return;
    }

    if (selectedTags.some((item) => slugifyQuestionTag(item) === slug)) {
      setTagInput("");
      return;
    }

    if (selectedTags.length >= 5) {
      setError("最多只能添加 5 个标签。");
      return;
    }

    setSelectedTags((current) => [...current, value]);
    setTagInput("");
    setError(null);
  };

  const removeTag = (value: string) => {
    setSelectedTags((current) => current.filter((item) => item !== value));
    setError(null);
  };

  const onApplyAiDraft = (draft: AiDraftResponse) => {
    if (draft.mode !== "question") {
      return;
    }

    if (draft.title) {
      setTitle(draft.title);
    }

    if (draft.content) {
      setContent(draft.content);
    }

    if (draft.tags.length > 0) {
      setSelectedTags(draft.tags);
    }

    setError(null);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const data = await requestApi<CreateQuestionResponse>("/api/questions", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          tags: selectedTags,
        }),
      });

      router.push(`/questions/${data.id}`);
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <CreationStudio
        eyebrow="问题发布"
        title="把一个模糊念头，整理成值得被认真回答的问题"
        description="提问页不只负责提交内容，也负责帮你把场景、背景和标签一次说清。标题要短，正文要实，标签要准。"
        imageSrc={campusMedia.questionCreate.imageSrc}
        imageAlt={campusMedia.questionCreate.imageAlt}
        pills={["场景聚焦", "正文补全", "标签策略", "AI 帮写"]}
        cues={[
          {
            icon: <MessageSquareText size={18} strokeWidth={2.1} />,
            title: "标题先收紧",
            description: "尽量聚焦到一个具体问题，而不是一串模糊诉求。",
          },
          {
            icon: <Lightbulb size={18} strokeWidth={2.1} />,
            title: "背景写完整",
            description: "把已尝试的方法和关键限制条件一起写出来。",
          },
          {
            icon: <Tags size={18} strokeWidth={2.1} />,
            title: "标签别堆满",
            description: "选 1 到 5 个最能概括主题的标签就够了。",
          },
        ]}
      />

      <section className="creator-layout">
        <div className="creator-main">
          <section className="form-surface">
            <div className="form-surface-head">
              <div>
                <h2>问题内容</h2>
                <p className="meta">文字保持简洁，但信息要完整，方便别人快速判断能否给出有效建议。</p>
              </div>
              <Link href="/questions" className="inline-link">
                返回问答区
              </Link>
            </div>

            <ErrorBanner message={error} />

            <form className="list" onSubmit={onSubmit}>
              <div className="field-stack">
                <label htmlFor="title">标题</label>
                <input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="例如：图书馆三楼晚上自习是否经常没有座位？"
                />
              </div>

              <div className="field-stack">
                <label htmlFor="content">正文</label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="说明你遇到的情况、已尝试过的方法，以及你希望得到哪类建议。"
                />
              </div>

              <QuestionTagEditor
                availableTags={availableTags}
                selectedTags={selectedTags}
                tagInput={tagInput}
                onTagInputChange={setTagInput}
                onAddTag={addTag}
                onRemoveTag={removeTag}
                disabled={submitting}
              />

              <div className="row">
                <button type="submit" disabled={submitting || !canSubmit}>
                  {submitting ? "提交中..." : "提交问题"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="creator-side">
          <AiDraftAssistant
            mode="question"
            current={{
              title,
              content,
              tags: selectedTags,
            }}
            disabled={submitting}
            onApply={onApplyAiDraft}
          />

          <section className="detail-sidebar-card">
            <div className="section-head section-head-compact">
              <div className="dashboard-heading-with-icon">
                <Sparkles size={18} strokeWidth={2.1} />
                <h3>发布建议</h3>
              </div>
            </div>
            <div className="detail-mini-list">
              <div className="detail-mini-item">
                <span>标题</span>
                <strong>直接点明场景</strong>
                <p>避免“求助”“在线等”这类空标题。</p>
              </div>
              <div className="detail-mini-item">
                <span>正文</span>
                <strong>先讲现状，再讲目标</strong>
                <p>别把关键信息拆散到评论区。</p>
              </div>
              <div className="detail-mini-item">
                <span>标签</span>
                <strong>少而准</strong>
                <p>标签是筛选入口，不是关键词堆砌区。</p>
              </div>
            </div>
          </section>
        </aside>
      </section>

    </main>
  );
}
