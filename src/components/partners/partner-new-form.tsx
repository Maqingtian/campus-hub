"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Clock3, MapPinned, Sparkles, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { AiDraftAssistant } from "@/components/ai/ai-draft-assistant";
import { requestApi } from "@/components/common/api";
import { CreationStudio } from "@/components/common/creation-studio";
import { ErrorBanner } from "@/components/common/error-banner";
import { campusMedia } from "@/constants/campus-media";
import type { AiDraftResponse } from "@/types/ai";

type PartnerType = {
  code: string;
  name: string;
};

type CreatePartnerResponse = {
  id: string;
};

export function PartnerNewForm() {
  const router = useRouter();
  const [types, setTypes] = useState<PartnerType[]>([]);
  const [typeCode, setTypeCode] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [meetingPoint, setMeetingPoint] = useState("");
  const [scheduleText, setScheduleText] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [maxMembers, setMaxMembers] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    requestApi<PartnerType[]>("/api/partners/types")
      .then((items) => {
        setTypes(items);
        if (items.length > 0) {
          setTypeCode(items[0].code);
        }
      })
      .catch((loadError: Error) => setError(loadError.message));
  }, []);

  const canSubmit = useMemo(
    () => typeCode.length > 0 && title.trim().length > 0 && content.trim().length > 0,
    [content, title, typeCode],
  );

  const onApplyAiDraft = (draft: AiDraftResponse) => {
    if (draft.mode !== "partner") {
      return;
    }

    if (draft.title) {
      setTitle(draft.title);
    }

    if (draft.content) {
      setContent(draft.content);
    }

    if (draft.meetingPoint) {
      setMeetingPoint(draft.meetingPoint);
    }

    if (draft.scheduleText) {
      setScheduleText(draft.scheduleText);
    }

    if (draft.contactNote) {
      setContactNote(draft.contactNote);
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
      const data = await requestApi<CreatePartnerResponse>("/api/partners", {
        method: "POST",
        body: JSON.stringify({
          typeCode,
          title: title.trim(),
          content: content.trim(),
          meetingPoint: meetingPoint.trim() || undefined,
          scheduleText: scheduleText.trim() || undefined,
          contactNote: contactNote.trim() || undefined,
          maxMembers: maxMembers ? Number(maxMembers) : undefined,
        }),
      });

      router.push(`/partners/${data.id}`);
    } catch (submitError) {
      setError((submitError as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <CreationStudio
        eyebrow="搭子发布"
        title="把一条招募帖，整理成更容易被信任也更容易被回应的协作邀请"
        description="搭子页最重要的不是情绪，而是预期清晰。招募目标、时间安排、集合点和联系方法都应该一眼说透。"
        imageSrc={campusMedia.partnerCreate.imageSrc}
        imageAlt={campusMedia.partnerCreate.imageAlt}
        pills={["招募目标", "协作节奏", "集合方式", "联系说明"]}
        cues={[
          {
            icon: <UsersRound size={18} strokeWidth={2.1} />,
            title: "先说想找谁",
            description: "告诉别人你需要什么类型的合作对象和参与方式。",
          },
          {
            icon: <Clock3 size={18} strokeWidth={2.1} />,
            title: "时间要稳定",
            description: "写清频次和时段，比笼统地说“有空就来”更有效。",
          },
          {
            icon: <MapPinned size={18} strokeWidth={2.1} />,
            title: "集合点明确",
            description: "地点越具体，申请的人越容易判断自己能否加入。",
          },
        ]}
      />

      <section className="creator-layout">
        <div className="creator-main">
          <section className="form-surface">
            <div className="form-surface-head">
              <div>
                <h2>招募信息</h2>
                <p className="meta">把目标、节奏和合作方式说清楚，筛掉不匹配的人，也更容易吸引合适的人。</p>
              </div>
              <Link href="/partners" className="inline-link">
                返回搭子区
              </Link>
            </div>

            <ErrorBanner message={error} />

            <form className="list" onSubmit={onSubmit}>
              <div className="field-stack">
                <label htmlFor="typeCode">类型</label>
                <select id="typeCode" value={typeCode} onChange={(event) => setTypeCode(event.target.value)}>
                  {types.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-stack">
                <label htmlFor="title">标题</label>
                <input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="例如：周三晚高数冲刺学习搭子"
                />
              </div>

              <div className="field-stack">
                <label htmlFor="content">需求描述</label>
                <textarea
                  id="content"
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  placeholder="说明你的目标、希望一起完成的事情，以及理想搭子的基本画像。"
                />
              </div>

              <div className="form-grid-2">
                <div className="field-stack">
                  <label htmlFor="meetingPoint">集合地点</label>
                  <input
                    id="meetingPoint"
                    value={meetingPoint}
                    onChange={(event) => setMeetingPoint(event.target.value)}
                    placeholder="例如：图书馆三楼东侧自习区"
                  />
                </div>

                <div className="field-stack">
                  <label htmlFor="scheduleText">时间安排</label>
                  <input
                    id="scheduleText"
                    value={scheduleText}
                    onChange={(event) => setScheduleText(event.target.value)}
                    placeholder="例如：每周二、周四 19:00-21:30"
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field-stack">
                  <label htmlFor="contactNote">联系说明</label>
                  <input
                    id="contactNote"
                    value={contactNote}
                    onChange={(event) => setContactNote(event.target.value)}
                    placeholder="例如：先站内信，再拉进临时群"
                  />
                </div>

                <div className="field-stack">
                  <label htmlFor="maxMembers">人数上限</label>
                  <input
                    id="maxMembers"
                    type="number"
                    min={1}
                    value={maxMembers}
                    onChange={(event) => setMaxMembers(event.target.value)}
                    placeholder="不填表示不限人数"
                  />
                </div>
              </div>

              <div className="row">
                <button type="submit" disabled={submitting || !canSubmit}>
                  {submitting ? "提交中..." : "提交需求"}
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="creator-side">
          <AiDraftAssistant
            mode="partner"
            current={{
              title,
              content,
              meetingPoint,
              scheduleText,
              contactNote,
            }}
            disabled={submitting}
            onApply={onApplyAiDraft}
          />

          <section className="detail-sidebar-card">
            <div className="section-head section-head-compact">
              <div className="dashboard-heading-with-icon">
                <Sparkles size={18} strokeWidth={2.1} />
                <h3>招募建议</h3>
              </div>
            </div>
            <div className="detail-mini-list">
              <div className="detail-mini-item">
                <span>目标</span>
                <strong>把合作内容写具体</strong>
                <p>别人需要先判断是否真能一起推进。</p>
              </div>
              <div className="detail-mini-item">
                <span>节奏</span>
                <strong>频率比热情更重要</strong>
                <p>明确的时间安排比一句“长期有效”更可信。</p>
              </div>
              <div className="detail-mini-item">
                <span>联系</span>
                <strong>入口尽量单一</strong>
                <p>先站内沟通，再扩展到群聊或线下碰头。</p>
              </div>
            </div>
          </section>
        </aside>
      </section>

    </main>
  );
}
