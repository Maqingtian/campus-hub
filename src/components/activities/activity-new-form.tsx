"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { CalendarRange, MapPinned, Sparkles, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { AiDraftAssistant } from "@/components/ai/ai-draft-assistant";
import { requestApi } from "@/components/common/api";
import { CreationStudio } from "@/components/common/creation-studio";
import { ErrorBanner } from "@/components/common/error-banner";
import { campusMedia } from "@/constants/campus-media";
import type { AiDraftResponse } from "@/types/ai";

function toIso(localDateTime: string) {
  return new Date(localDateTime).toISOString();
}

export function ActivityNewForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [capacity, setCapacity] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const timeValid = useMemo(() => {
    if (!startAt || !endAt) {
      return false;
    }
    return new Date(endAt).getTime() > new Date(startAt).getTime();
  }, [endAt, startAt]);

  const canSubmit = useMemo(
    () => title.trim().length > 0 && content.trim().length > 0 && location.trim().length > 0 && timeValid,
    [content, location, timeValid, title],
  );

  const onApplyAiDraft = (draft: AiDraftResponse) => {
    if (draft.mode !== "activity") {
      return;
    }

    if (draft.title) {
      setTitle(draft.title);
    }

    if (draft.content) {
      setContent(draft.content);
    }

    if (draft.location) {
      setLocation(draft.location);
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
      await requestApi("/api/activities", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          location: location.trim(),
          startAt: toIso(startAt),
          endAt: toIso(endAt),
          capacity: capacity ? Number(capacity) : undefined,
        }),
      });

      router.push("/activities");
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <CreationStudio
        eyebrow="活动发布"
        title="把一场校园活动，包装成更清楚也更愿意报名的发布页"
        description="活动页要同时讲清亮点、安排、地点和时间节奏。好的活动文案不是热闹，而是让人一眼知道值不值得参加。"
        imageSrc={campusMedia.activityCreate.imageSrc}
        imageAlt={campusMedia.activityCreate.imageAlt}
        pills={["活动目标", "时间节奏", "地点清晰", "参与收益"]}
        cues={[
          {
            icon: <CalendarRange size={18} strokeWidth={2.1} />,
            title: "时间先说透",
            description: "开始和结束都写明，避免报名后再反复确认。",
          },
          {
            icon: <MapPinned size={18} strokeWidth={2.1} />,
            title: "地点能落地",
            description: "具体到教室、楼层或集合点，不留模糊空间。",
          },
          {
            icon: <UsersRound size={18} strokeWidth={2.1} />,
            title: "收益写具体",
            description: "告诉别人来参加后能收获什么，不只写氛围。",
          },
        ]}
      />

      <section className="creator-layout">
        <div className="creator-main">
          <section className="form-surface">
            <div className="form-surface-head">
              <div>
                <h2>活动信息</h2>
                <p className="meta">信息越完整，报名决策越快。正文尽量同时覆盖亮点、安排和注意事项。</p>
              </div>
              <Link href="/activities" className="inline-link">
                返回活动区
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
                  placeholder="例如：周三晚算法刷题自习"
                />
              </div>

              <div className="field-stack">
                <label htmlFor="content">活动说明</label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="说明活动亮点、参与对象、安排节奏和注意事项。"
                />
              </div>

              <div className="form-grid-2">
                <div className="field-stack">
                  <label htmlFor="location">地点</label>
                  <input
                    id="location"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="例如：图书馆 302"
                  />
                </div>

                <div className="field-stack">
                  <label htmlFor="capacity">人数上限</label>
                  <input
                    id="capacity"
                    type="number"
                    min={1}
                    value={capacity}
                    onChange={(event) => setCapacity(event.target.value)}
                    placeholder="不填表示不限人数"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-stack">
                  <label htmlFor="startAt">开始时间</label>
                  <input
                    id="startAt"
                    type="datetime-local"
                    value={startAt}
                    onChange={(event) => setStartAt(event.target.value)}
                  />
                </div>

                <div className="field-stack">
                  <label htmlFor="endAt">结束时间</label>
                  <input
                    id="endAt"
                    type="datetime-local"
                    value={endAt}
                    onChange={(event) => setEndAt(event.target.value)}
                  />
                </div>
              </div>

              {!timeValid && startAt && endAt ? <p className="error-text">结束时间必须晚于开始时间。</p> : null}

              <div className="row">
                <button type="submit" disabled={submitting || !canSubmit}>
                  {submitting ? "提交中..." : "提交活动"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="creator-side">
          <AiDraftAssistant
            mode="activity"
            current={{
              title,
              content,
              location,
            }}
            disabled={submitting}
            onApply={onApplyAiDraft}
          />

          <section className="detail-sidebar-card">
            <div className="section-head section-head-compact">
              <div className="dashboard-heading-with-icon">
                <Sparkles size={18} strokeWidth={2.1} />
                <h3>策划要点</h3>
              </div>
            </div>
            <div className="detail-mini-list">
              <div className="detail-mini-item">
                <span>目标</span>
                <strong>先说活动为什么办</strong>
                <p>参与者先看价值，再看热闹程度。</p>
              </div>
              <div className="detail-mini-item">
                <span>安排</span>
                <strong>用时间线组织内容</strong>
                <p>不要把签到、开场、自由交流写成一大段。</p>
              </div>
              <div className="detail-mini-item">
                <span>人数</span>
                <strong>限制要真实</strong>
                <p>人数上限会直接影响报名判断和到场意愿。</p>
              </div>
            </div>
          </section>
        </aside>
      </section>

    </main>
  );
}
