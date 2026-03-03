"use client";

import { useEffect, useState } from "react";
import { ErrorBanner } from "@/components/common/error-banner";
import { requestApi } from "@/components/common/api";

type QuestionItem = {
  id: string;
  title: string;
};

type ActivityItem = {
  id: string;
  title: string;
  isHidden: boolean;
};

type QuestionListResponse = {
  items: QuestionItem[];
};

type ActivityListResponse = {
  items: ActivityItem[];
};

export function AdminMainPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [answerId, setAnswerId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [questionData, activityData] = await Promise.all([
        requestApi<QuestionListResponse>("/api/questions?page=1&pageSize=20"),
        requestApi<ActivityListResponse>("/api/activities?page=1&pageSize=20&includeHidden=true"),
      ]);

      setQuestions(questionData.items);
      setActivities(activityData.items);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  const onDeleteQuestion = async (id: string) => {
    try {
      await requestApi(`/api/admin/questions/${id}/delete`, { method: "POST" });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onDeleteAnswer = async () => {
    try {
      await requestApi(`/api/admin/answers/${answerId}/delete`, { method: "POST" });
      setAnswerId("");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onToggleActivity = async (id: string, isHidden: boolean) => {
    try {
      await requestApi(`/api/admin/activities/${id}/visibility`, {
        method: "PATCH",
        body: JSON.stringify({ isHidden: !isHidden }),
      });
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main className="page-panel">
      <h1 className="page-title">管理台</h1>
      <ErrorBanner message={error} />

      <section className="list">
        <h2>问题管理（软删除）</h2>
        {questions.map((item) => (
          <article key={item.id} className="card">
            <p>{item.title}</p>
            <div className="row">
              <button className="danger" onClick={() => onDeleteQuestion(item.id)}>
                删除问题
              </button>
            </div>
          </article>
        ))}
      </section>

      <section className="list">
        <h2>回答管理（按回答 ID 删除）</h2>
        <div className="row">
          <input
            placeholder="请输入回答 ID"
            value={answerId}
            onChange={(event) => setAnswerId(event.target.value)}
          />
          <button className="danger" onClick={onDeleteAnswer}>
            删除回答
          </button>
        </div>
      </section>

      <section className="list">
        <h2>活动可见性管理</h2>
        {activities.map((item) => (
          <article key={item.id} className="card">
            <p>
              {item.title} | 当前状态：{item.isHidden ? "隐藏" : "可见"}
            </p>
            <div className="row">
              <button onClick={() => onToggleActivity(item.id, item.isHidden)}>
                {item.isHidden ? "取消隐藏" : "隐藏活动"}
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
