"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";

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
      .catch((err: Error) => setError(err.message));
  }, []);

  const canSubmit = useMemo(
    () => typeCode.length > 0 && title.trim().length > 0 && content.trim().length > 0,
    [content, title, typeCode],
  );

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
          maxMembers: maxMembers ? Number(maxMembers) : undefined,
        }),
      });

      router.push(`/partners/${data.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-panel">
      <h1 className="page-title">发布搭子需求</h1>
      <p className="meta">发布需求需要完成 GitHub 登录。建议写清楚时间、地点和预期人数。</p>
      <ErrorBanner message={error} />
      <form className="list" onSubmit={onSubmit}>
        <label htmlFor="typeCode">类型</label>
        <select id="typeCode" value={typeCode} onChange={(event) => setTypeCode(event.target.value)}>
          {types.map((item) => (
            <option key={item.code} value={item.code}>
              {item.name}
            </option>
          ))}
        </select>

        <label htmlFor="title">标题</label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="例如：高数冲刺学习搭子"
        />

        <label htmlFor="content">需求描述</label>
        <textarea
          id="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder="说明你的目标、可参与时间和希望匹配的人群"
        />

        <label htmlFor="maxMembers">人数上限（可选）</label>
        <input
          id="maxMembers"
          type="number"
          min={1}
          value={maxMembers}
          onChange={(event) => setMaxMembers(event.target.value)}
          placeholder="不填表示不限人数"
        />

        <div className="row">
          <button type="submit" disabled={submitting || !canSubmit}>
            {submitting ? "提交中..." : "提交"}
          </button>
        </div>
      </form>
    </main>
  );
}
