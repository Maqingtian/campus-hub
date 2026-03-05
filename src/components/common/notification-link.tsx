"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { requestApi } from "@/components/common/api";

type UnreadCountResponse = {
  unreadCount: number;
};

export function NotificationLink({ enabled }: { enabled: boolean }) {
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
    <Link href="/notifications" className="notification-nav-link">
      通知
      {unreadCount > 0 && <span className="notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}
    </Link>
  );
}
