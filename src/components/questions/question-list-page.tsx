"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  // 统一读取问题列表，支持首屏加载、分页切换和手动刷新复用。
  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);
      try {
        const result = await requestApi<QuestionListResponse>(
          `/api/questions?page=${page}&pageSize=${pageSize}`,
        );
        setData(result);
        if (showRefreshNotice) {
          showSuccess("问题列表已刷新");
        }
      } catch (err) {
        showError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, showError, showSuccess],
  );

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
          <button
            className="secondary"
            type="button"
            onClick={() => load(true)}
            disabled={loading}
          >
            {loading ? "刷新中..." : "刷新"}
          </button>
          <Link href="/questions/new">发布问题</Link>
        </div>
      </div>

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="list">
        <h2>筛选与总览</h2>
        <input
          placeholder="按标题、内容或发布者筛选"
          value={keyword}
          onChange={(event) => {
            clearFeedback();
            setKeyword(event.target.value);
          }}
        />
        {loading && !data ? (
          <StatePanel
            variant="loading"
            title="正在加载问题数据"
            description="列表加载完成后会展示最新的问题与回答数量。"
          />
        ) : (
          <p className="meta">
            共 {data?.total ?? 0} 个问题，当前显示 {filteredItems.length} 个。发布问题需要先完成 GitHub
            登录。
          </p>
        )}
        <div className="row">
          <label htmlFor="questionPageSize">每页条数</label>
          <select
            id="questionPageSize"
            value={String(pageSize)}
            onChange={(event) => {
              setPage(1);
              setPageSize(Number(event.target.value));
            }}
          >
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="50">50</option>
          </select>
        </div>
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
          <StatePanel
            variant="empty"
            title="当前还没有问题"
            description="可以先发布一个问题，验证提问与回答完整流程。"
            actionLabel="去发布问题"
            actionHref="/questions/new"
          />
        )}
        {!loading && data && data.items.length > 0 && filteredItems.length === 0 && (
          <StatePanel
            variant="empty"
            title="没有匹配当前筛选条件的问题"
            description="可尝试清空关键词，或切换分页后再查看。"
          />
        )}
      </div>

      <section className="row" style={{ justifyContent: "space-between" }}>
        <button
          className="secondary"
          type="button"
          disabled={loading || page <= 1}
          onClick={() => setPage((value) => Math.max(1, value - 1))}
        >
          上一页
        </button>
        <p className="meta">
          第 {data?.page ?? page} 页 / 共 {data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1} 页
        </p>
        <button
          className="secondary"
          type="button"
          disabled={loading || !data || data.page * data.pageSize >= data.total}
          onClick={() => setPage((value) => value + 1)}
        >
          下一页
        </button>
      </section>
    </main>
  );
}
