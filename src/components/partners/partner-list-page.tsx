"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";

type PartnerType = {
  code: string;
  name: string;
};

type PartnerPost = {
  id: string;
  title: string;
  content: string;
  maxMembers: number | null;
  status: "OPEN" | "CLOSED";
  applicationCount: number;
  myApplicationStatus: "PENDING" | "ACCEPTED" | "REJECTED" | null;
  type: {
    code: string;
    name: string;
  };
  owner: {
    name: string | null;
    email: string | null;
  };
};

type PartnerListResponse = {
  items: PartnerPost[];
  total: number;
  page: number;
  pageSize: number;
};

function formatPostStatus(status: "OPEN" | "CLOSED") {
  return status === "OPEN" ? "招募中" : "已关闭";
}

function formatApplicationStatus(status: "PENDING" | "ACCEPTED" | "REJECTED" | null) {
  if (status === "PENDING") {
    return "待处理";
  }
  if (status === "ACCEPTED") {
    return "已通过";
  }
  if (status === "REJECTED") {
    return "已拒绝";
  }
  return "未申请";
}

export function PartnerListPage() {
  const [types, setTypes] = useState<PartnerType[]>([]);
  const [typeFilter, setTypeFilter] = useState("");
  const [mine, setMine] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<PartnerListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (currentType: string, currentMine: boolean) => {
    setLoading(true);
    try {
      const query = new URLSearchParams({ page: "1", pageSize: "20" });
      if (currentType) {
        query.set("type", currentType);
      }
      if (currentMine) {
        query.set("mine", "true");
      }

      const result = await requestApi<PartnerListResponse>(`/api/partners?${query.toString()}`);
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    requestApi<PartnerType[]>("/api/partners/types")
      .then(setTypes)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    load(typeFilter, mine).catch(() => undefined);
  }, [load, mine, typeFilter]);

  // 前端关键词筛选，用于快速定位当前页内的需求。
  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const key = keyword.trim().toLowerCase();

    if (!key) {
      return source;
    }

    return source.filter((item) => {
      const owner = (item.owner.name ?? item.owner.email ?? "").toLowerCase();
      return (
        item.title.toLowerCase().includes(key) ||
        item.content.toLowerCase().includes(key) ||
        owner.includes(key)
      );
    });
  }, [data?.items, keyword]);

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">搭子需求</h1>
        <div className="row">
          <button
            className="secondary"
            type="button"
            onClick={() => load(typeFilter, mine)}
            disabled={loading}
          >
            {loading ? "刷新中..." : "刷新"}
          </button>
          <Link href="/partners/new">发布需求</Link>
        </div>
      </div>

      <ErrorBanner message={error} />

      <section className="list">
        <h2>筛选与总览</h2>
        <div className="row">
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="">全部类型</option>
            {types.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
          <button className="secondary" type="button" onClick={() => setMine((value) => !value)}>
            {mine ? "查看全部" : "只看我发布"}
          </button>
        </div>
        <input
          placeholder="按标题、内容或发布者筛选"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        {loading && !data ? (
          <p className="meta">正在加载搭子需求数据...</p>
        ) : (
          <p className="meta">
            共 {data?.total ?? 0} 条需求，当前显示 {filteredItems.length} 条。发布需求和申请加入需先完成
            GitHub 登录。
          </p>
        )}
      </section>

      <div className="list">
        {filteredItems.map((item) => (
          <article key={item.id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <Link href={`/partners/${item.id}`}>
                <strong>{item.title}</strong>
              </Link>
              <Link href={`/partners/${item.id}`}>查看详情</Link>
            </div>
            <p>{item.content.slice(0, 160)}</p>
            <p className="meta">
              类型：{item.type.name} | 发布者：{item.owner.name ?? item.owner.email ?? "匿名"} | 状态：
              {formatPostStatus(item.status)} | 申请数：{item.applicationCount} | 我的申请：
              {formatApplicationStatus(item.myApplicationStatus)}
              {item.maxMembers ? ` | 人数上限：${item.maxMembers}` : ""}
            </p>
          </article>
        ))}
        {!loading && data && data.items.length === 0 && <p>暂无搭子需求。可先发布一条需求用于联调。</p>}
        {!loading && data && data.items.length > 0 && filteredItems.length === 0 && (
          <p>没有匹配当前筛选条件的搭子需求。</p>
        )}
      </div>
    </main>
  );
}
