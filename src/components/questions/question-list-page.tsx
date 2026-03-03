"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ErrorBanner } from "@/components/common/error-banner";
import { formatDate, requestApi } from "@/components/common/api";

type QuestionListItem = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: {
    name: string | null;
    email: string | null;
  };
  answerCount: number;
};

type QuestionListResponse = {
  items: QuestionListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export function QuestionListPage() {
  const [data, setData] = useState<QuestionListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // 统一读取问题列表，支持首次加载和手动刷新复用。
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await requestApi<QuestionListResponse>("/api/questions?page=1&pageSize=20");
      setData(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const key = keyword.trim().toLowerCase();

    if (!key) {
      return source;
    }

    return source.filter((item) => {
      const author = (item.author.name ?? item.author.email ?? "").toLowerCase();
      return (
        item.title.toLowerCase().includes(key) ||
        item.content.toLowerCase().includes(key) ||
        author.includes(key)
      );
    });
  }, [data?.items, keyword]);

  return (
    <main className="page-panel">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1 className="page-title">问题列表</h1>
        <div className="row">
          <button className="secondary" type="button" onClick={load} disabled={loading}>
            {loading ? "刷新中..." : "刷新"}
          </button>
          <Link href="/questions/new">发布问题</Link>
        </div>
      </div>
      <ErrorBanner message={error} />

      <section className="list">
        <h2>筛选与总览</h2>
        <input
          placeholder="按标题、内容或发布者筛选"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        {loading && !data ? (
          <p className="meta">正在加载问题数据...</p>
        ) : (
          <p className="meta">
            共 {data?.total ?? 0} 个问题，当前显示 {filteredItems.length} 个。发布问题需要先完成 GitHub
            登录。
          </p>
        )}
      </section>

      <div className="list">
        {filteredItems.map((item) => (
          <article key={item.id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <Link href={`/questions/${item.id}`}>
                <strong>{item.title}</strong>
              </Link>
              <Link href={`/questions/${item.id}`}>查看详情</Link>
            </div>
            <p>{item.content.slice(0, 140)}</p>
            <p className="meta">
              发布者：{item.author.name ?? item.author.email ?? "匿名"} | 回答数：{item.answerCount} |{" "}
              {formatDate(item.createdAt)}
            </p>
          </article>
        ))}
        {!loading && data && data.items.length === 0 && (
          <p>暂无问题。可先点击“发布问题”创建第一条内容。</p>
        )}
        {!loading && data && data.items.length > 0 && filteredItems.length === 0 && (
          <p>没有匹配当前筛选条件的问题。</p>
        )}
      </div>
    </main>
  );
}
