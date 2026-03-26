"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { requestApi } from "@/components/common/api";

type UnreadCountResponse = {
  unreadCount: number;
};

export function NotificationLink({ enabled, active = false }: { enabled: boolean; active?: boolean }) {
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    if (!enabled) {
      setUnreadCount(0);
      return;
    }

    try {
      const result = await requestApi<UnreadCountResponse>("/api/notifications/unread-count");
      setUnreadCount(result.unreadCount);
    } catch {
      setUnreadCount(0);
    }
  }, [enabled]);

  useEffect(() => {
    loadUnreadCount().catch(() => undefined);

    if (!enabled) {
      return;
    }

    const timer = setInterval(() => {
      loadUnreadCount().catch(() => undefined);
    }, 30000);

    return () => {
      clearInterval(timer);
    };
  }, [enabled, loadUnreadCount]);

  if (!enabled) {
    return null;
  }

  return (
    <Link
      href="/notifications"
      className={active ? "site-nav-link site-nav-link-active notification-nav-link" : "site-nav-link notification-nav-link"}
    >
      <Bell size={16} strokeWidth={2.1} />
      <span>通知</span>
      {unreadCount > 0 && <span className="notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
    </Link>
  );
}
