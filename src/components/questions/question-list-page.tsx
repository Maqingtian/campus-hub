"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpenText, MessageSquarePlus, RefreshCw, Search, Sparkles, Tags } from "lucide-react";
import { formatDate, requestApi } from "@/components/common/api";
import { BusinessInsightBoard } from "@/components/common/business-insight-board";
import { FeedbackBanner } from "@/components/common/feedback-banner";
import { ModuleHero } from "@/components/common/module-hero";
import { StatePanel } from "@/components/common/state-panel";
import { useFeedback } from "@/components/common/use-feedback";
import { QuestionTagList } from "@/components/questions/question-tag-list";
import { campusMedia } from "@/constants/campus-media";

type QuestionTag = {
  id: string;
  name: string;
  slug: string;
};

type QuestionTagOption = QuestionTag & {
  usageCount: number;
};

type QuestionListItem = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author: {
    name: string | null;
    email: string | null;
  };
  tags: QuestionTag[];
  answerCount: number;
};

type QuestionListResponse = {
  items: QuestionListItem[];
  total: number;
  page: number;
  pageSize: number;
};

function truncateText(value: string, length: number) {
  if (value.length <= length) {
    return value;
  }
  return `${value.slice(0, length).trim()}...`;
}

export function QuestionListPage() {
  const searchParams = useSearchParams();
  const [data, setData] = useState<QuestionListResponse | null>(null);
  const [tags, setTags] = useState<QuestionTagOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { feedback, showError, showSuccess, clearFeedback } = useFeedback();

  const loadTags = useCallback(async () => {
    try {
      const result = await requestApi<QuestionTagOption[]>("/api/questions/tags");
      setTags(result);
    } catch {
      setTags([]);
    }
  }, []);

  const load = useCallback(
    async (showRefreshNotice = false) => {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          page: String(page),
          pageSize: String(pageSize),
        });

        if (selectedTag) {
          query.set("tag", selectedTag);
        }

        const result = await requestApi<QuestionListResponse>(`/api/questions?${query.toString()}`);
        setData(result);

        if (showRefreshNotice) {
          showSuccess("问答列表已刷新。");
        }
      } catch (error) {
        showError((error as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [page, pageSize, selectedTag, showError, showSuccess],
  );

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  useEffect(() => {
    loadTags().catch(() => undefined);
  }, [loadTags]);

  useEffect(() => {
    const tagFromQuery = searchParams.get("tag") ?? "";
    setSelectedTag((current) => (current === tagFromQuery ? current : tagFromQuery));
    setPage(1);
  }, [searchParams]);

  const filteredItems = useMemo(() => {
    const source = data?.items ?? [];
    const normalizedKeyword = keyword.trim().toLowerCase();

    if (!normalizedKeyword) {
      return source;
    }

    return source.filter((item) => {
      const author = (item.author.name ?? item.author.email ?? "").toLowerCase();
      const tagText = item.tags.map((tag) => tag.name.toLowerCase()).join(" ");

      return (
        item.title.toLowerCase().includes(normalizedKeyword) ||
        item.content.toLowerCase().includes(normalizedKeyword) ||
        author.includes(normalizedKeyword) ||
        tagText.includes(normalizedKeyword)
      );
    });
  }, [data?.items, keyword]);

  const selectedTagLabel = useMemo(
    () => tags.find((item) => item.slug === selectedTag)?.name ?? "全部标签",
    [selectedTag, tags],
  );

  const questionStats = useMemo(() => {
    const visibleItems = filteredItems;
    const totalAnswers = visibleItems.reduce((sum, item) => sum + item.answerCount, 0);
    const unansweredCount = visibleItems.filter((item) => item.answerCount === 0).length;
    const answeredCount = visibleItems.length - unansweredCount;
    const hotCount = visibleItems.filter((item) => item.answerCount >= 3).length;
    const tagMap = new Map<string, { name: string; count: number }>();

    for (const item of visibleItems) {
      for (const tag of item.tags) {
        const current = tagMap.get(tag.slug);
        tagMap.set(tag.slug, {
          name: tag.name,
          count: (current?.count ?? 0) + 1,
        });
      }
    }

    const topTags = [...tagMap.entries()]
      .map(([slug, value]) => ({ slug, ...value }))
      .sort((left, right) => right.count - left.count)
      .slice(0, 4);

    const mostDiscussed = [...visibleItems].sort((left, right) => right.answerCount - left.answerCount)[0] ?? null;
    const newestQuestion =
      [...visibleItems].sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      )[0] ?? null;

    return {
      averageAnswers: visibleItems.length ? (totalAnswers / visibleItems.length).toFixed(1) : "0.0",
      unansweredCount,
      answeredCount,
      hotCount,
      tagCoverage: tagMap.size,
      topTags,
      mostDiscussed,
      newestQuestion,
    };
  }, [filteredItems]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const onSelectTag = (slug: string) => {
    clearFeedback();
    setPage(1);
    setSelectedTag((current) => (current === slug ? "" : slug));
  };

  return (
    <main className="page-panel question-page-modern">
      <ModuleHero
        eyebrow="问答列表"
        title="最近的问题"
        description="问题、回复和常用标签都在这里。"
        artSrc={campusMedia.questionListHero.imageSrc}
        artAlt={campusMedia.questionListHero.imageAlt}
        chips={["常用标签", "新回复", "回复数量", "发布时间"]}
        stats={[
          { label: "看什么", value: "标题和回复", note: "扫一眼就能知道是不是你要找的。" },
          { label: "内容范围", value: "课程 / 生活", note: "课程和校园生活里的问题都能找到。" },
          { label: "标签筛选", value: "按标签找", note: "点标签就能继续缩小范围。" },
        ]}
        highlights={[
          { label: "标签", value: selectedTagLabel },
          { label: "页码", value: `${data?.page ?? page} / ${totalPages}` },
        ]}
        actions={
          <>
            <Link href="/questions/new" className="inline-link">
              <MessageSquarePlus size={16} strokeWidth={2.1} />
              发问题
            </Link>
            <button className="secondary" type="button" onClick={() => void load(true)} disabled={loading}>
              <RefreshCw size={16} strokeWidth={2.1} />
              {loading ? "刷新中..." : "刷新列表"}
            </button>
          </>
        }
      />

      <BusinessInsightBoard
        eyebrow="问答概况"
        title="回复和新问题"
        description="回复多的、刚发出的、还没人回的，都会放在前面。"
        metrics={[
          {
            label: "问题数",
            value: filteredItems.length,
            note: "符合筛选条件的问题数。",
            tone: "primary",
          },
          {
            label: "平均回复",
            value: questionStats.averageAnswers,
            note: "每条问题的平均回复数。",
            tone: "sky",
          },
          {
            label: "待回复",
            value: questionStats.unansweredCount,
            note: "还没人回复的问题。",
            tone: "accent",
          },
          {
            label: "标签数",
            value: questionStats.tagCoverage,
            note: "本页出现过的标签数。",
            tone: "neutral",
          },
        ]}
        breakdownTitle="回复情况"
        breakdown={[
          {
            label: "已有回复",
            value: questionStats.answeredCount,
            note: "这些问题已经有人接着聊了。",
            tone: "primary",
          },
          {
            label: "待回复",
            value: questionStats.unansweredCount,
            note: "这些问题还没人回。",
            tone: "accent",
          },
          {
            label: "讨论较多",
            value: questionStats.hotCount,
            note: "回复数在 3 条及以上。",
            tone: "sky",
          },
          {
            label: "筛选结果",
            value: filteredItems.length,
            note: "本页还在显示的问题。",
            tone: "neutral",
          },
        ]}
        highlightsTitle="最近几项"
        highlights={[
          {
            label: "回复最多",
            value: questionStats.mostDiscussed?.title ?? "还没有明显的讨论",
            note: questionStats.mostDiscussed
              ? `${questionStats.mostDiscussed.answerCount} 条回复`
              : "看看新发的问题。",
            href: questionStats.mostDiscussed ? `/questions/${questionStats.mostDiscussed.id}` : undefined,
          },
          {
            label: "最新问题",
            value: questionStats.newestQuestion?.title ?? "还没有新问题",
            note: questionStats.newestQuestion
              ? `发布时间：${formatDate(questionStats.newestQuestion.createdAt)}`
              : "等下一条新问题。",
            href: questionStats.newestQuestion ? `/questions/${questionStats.newestQuestion.id}` : undefined,
          },
          {
            label: "常用标签",
            value:
              questionStats.topTags[0] ? `#${questionStats.topTags[0].name}` : selectedTag ? `#${selectedTagLabel}` : "全部标签",
            note: questionStats.topTags[0]
              ? `本页有 ${questionStats.topTags[0].count} 条问题`
              : "换个标签继续看。",
          },
          {
            label: "关键词",
            value: keyword.trim() ? keyword.trim() : "未输入",
            note: selectedTag ? `已选标签：${selectedTagLabel}` : "现在没有限制标签。",
          },
        ]}
      />

      <FeedbackBanner type={feedback?.type ?? "info"} message={feedback?.message ?? null} />

      <section className="module-surface">
        <div className="section-head">
          <div>
            <h2>筛选问题</h2>
            <p className="meta">按关键词和标签缩小范围。</p>
          </div>
        </div>

        <div className="module-stat-ribbon">
          <article className="module-stat-card">
            <span>问题总数</span>
            <strong>{data?.total ?? 0}</strong>
            <p>全部问题数量。</p>
          </article>
          <article className="module-stat-card">
            <span>筛选结果</span>
            <strong>{filteredItems.length}</strong>
            <p>筛选后还能看到的问题。</p>
          </article>
          <article className="module-stat-card">
            <span>常用标签</span>
            <strong>{questionStats.topTags[0]?.name ?? "暂无"}</strong>
            <p>本页出现最多的标签。</p>
          </article>
        </div>

        <div className="module-filter-grid">
          <label className="filter-field">
            <span>关键词</span>
            <div className="filter-input-wrap">
              <Search size={16} strokeWidth={2.1} />
              <input
                placeholder="按标题、内容、作者或标签搜索"
                value={keyword}
                onChange={(event) => {
                  clearFeedback();
                  setKeyword(event.target.value);
                }}
              />
            </div>
          </label>

          <label className="filter-field">
            <span>每页条数</span>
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
          </label>
        </div>

        <div className="module-tag-panel">
          <div className="module-tag-head">
            <span className="chip-label">
              <Tags size={14} strokeWidth={2.1} />
              常用标签
            </span>
            {selectedTag ? (
              <button className="secondary" type="button" onClick={() => onSelectTag(selectedTag)}>
                清空标签
              </button>
            ) : null}
          </div>
          <div className="question-tag-row">
            <button
              type="button"
              className={selectedTag ? "question-tag-chip" : "question-tag-chip question-tag-chip-active"}
              onClick={() => onSelectTag("")}
            >
              全部
            </button>
            {tags.map((item) => (
              <button
                key={item.slug}
                type="button"
                className={selectedTag === item.slug ? "question-tag-chip question-tag-chip-active" : "question-tag-chip"}
                onClick={() => onSelectTag(item.slug)}
              >
                #{item.name}
                <span className="question-tag-count">{item.usageCount}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {loading && !data ? (
        <StatePanel variant="loading" title="正在加载问答" description="列表马上就好。" />
      ) : null}

      <section className="collection-grid">
        {filteredItems.map((item) => (
          <article key={item.id} className="collection-card">
            <div className="collection-card-head">
              <div className="collection-card-title-group">
                <span className="type-badge type-badge-question">
                  <BookOpenText size={14} strokeWidth={2.1} />
                  问答
                </span>
                <Link href={`/questions/${item.id}`} className="collection-card-title-link">
                  <strong>{item.title}</strong>
                </Link>
              </div>
              <span className="collection-badge">{item.answerCount} 条回复</span>
            </div>

            <p className="collection-card-excerpt">{truncateText(item.content, 180)}</p>

            <QuestionTagList tags={item.tags} activeTagSlug={selectedTag} onSelectTag={(tag) => onSelectTag(tag.slug)} />

            <div className="collection-meta-row">
              <span className="collection-meta-pill">作者：{item.author.name ?? item.author.email ?? "匿名用户"}</span>
              <span className="collection-meta-pill">{formatDate(item.createdAt)}</span>
              <span className="collection-meta-pill">
                <Sparkles size={14} strokeWidth={2.1} />
                {item.answerCount === 0 ? "还没有回复" : "可以继续追问"}
              </span>
            </div>

            <div className="collection-card-actions">
              <Link href={`/questions/${item.id}`} className="inline-link">
                查看详情
              </Link>
            </div>
          </article>
        ))}
      </section>

      {!loading && data && data.items.length === 0 ? (
        <StatePanel
          variant="empty"
          title="还没有问题"
          description="发出第一条问题后，这里就会显示出来。"
          actionLabel="发问题"
          actionHref="/questions/new"
        />
      ) : null}

      {!loading && data && data.items.length > 0 && filteredItems.length === 0 ? (
        <StatePanel
          variant="empty"
          title="没有找到符合条件的问题"
          description="换个关键词或标签试试。"
        />
      ) : null}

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
          第 {data?.page ?? page} 页 / 共 {totalPages} 页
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
