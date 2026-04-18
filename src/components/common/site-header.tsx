"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BellRing,
  Bot,
  CalendarPlus2,
  CalendarRange,
  LayoutGrid,
  MapPinned,
  MessageSquarePlus,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import { AiButlerPanel } from "@/components/ai/ai-butler-panel";
import { NotificationLink } from "@/components/common/notification-link";

type Viewer = {
  name: string | null;
  email: string | null;
  role: string | null;
} | null;

type SiteHeaderProps = {
  viewer: Viewer;
  children: React.ReactNode;
};

const navItems = [
  {
    href: "/",
    label: "首页",
    icon: LayoutGrid,
    headline: "首页",
    description: "最近发布、待办和新通知会显示在这里。",
    focus: "dashboard",
  },
  {
    href: "/questions",
    label: "问答",
    icon: MessageSquareText,
    headline: "问答列表",
    description: "问题、回复和标签都在这里。",
    focus: "questions",
  },
  {
    href: "/activities",
    label: "活动",
    icon: CalendarRange,
    headline: "活动列表",
    description: "时间、地点和报名人数都写在列表里。",
    focus: "activities",
  },
  {
    href: "/partners",
    label: "搭子",
    icon: UsersRound,
    headline: "搭子列表",
    description: "招募信息、申请状态和人数都能看到。",
    focus: "partners",
  },
  {
    href: "/map",
    label: "地图",
    icon: MapPinned,
    headline: "校园地图",
    description: "教室、窗口、常用地点和评价都在图上。",
    focus: "map",
  },
  {
    href: "/ai",
    label: "AI 助手",
    icon: Bot,
    headline: "AI 助手",
    description: "想问什么，直接在这里开口。",
    focus: "ai",
  },
];

const quickActions = [
  { href: "/questions/new", label: "发问题", icon: MessageSquarePlus },
  { href: "/activities/new", label: "发活动", icon: CalendarPlus2 },
  { href: "/partners/new", label: "发搭子", icon: UsersRound },
];

function getRoleLabel(role: string | null | undefined) {
  return role === "ADMIN" ? "管理员" : "普通用户";
}

function getCurrentSection(pathname: string) {
  if (pathname === "/notifications") {
    return {
      label: "所在页面",
      headline: "通知中心",
      description: "未读通知、报名提醒和申请消息都在这里。",
      focus: "notifications",
    };
  }

  if (pathname === "/me") {
    return {
      label: "所在页面",
      headline: "我的页面",
      description: "我的问题、报名、申请和账号设置都在这里。",
      focus: "workspace",
    };
  }

  if (pathname.startsWith("/settings/notifications")) {
    return {
      label: "所在页面",
      headline: "通知设置",
      description: "邮件确认、提醒开关和订阅分类都在这里。",
      focus: "notifications",
    };
  }

  if (pathname.startsWith("/login")) {
    return {
      label: "所在页面",
      headline: "登录",
      description: "登录后即可查看通知、记录和个人页面。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/register")) {
    return {
      label: "所在页面",
      headline: "注册",
      description: "用邮箱注册后，记录会保留在账号里。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/forgot-password") || pathname.startsWith("/reset-password")) {
    return {
      label: "所在页面",
      headline: "找回账号",
      description: "用邮箱重设密码，原来的记录不会丢。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/admin")) {
    return {
      label: "所在页面",
      headline: "管理台",
      description: "处理记录、隐藏内容和账号状态都在这里。",
      focus: "admin",
    };
  }

  const matched = navItems.find(
    (item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)),
  );

  return {
    label: "所在页面",
    headline: matched?.headline ?? navItems[0].headline,
    description: matched?.description ?? navItems[0].description,
    focus: matched?.focus ?? navItems[0].focus,
  };
}

function getAiLink(pathname: string, focus: string) {
  const promptMap: Array<{ match: (value: string) => boolean; prompt: string }> = [
    {
      match: (value) => value.startsWith("/questions"),
      prompt: "哪些问题还没有回复",
    },
    {
      match: (value) => value.startsWith("/activities"),
      prompt: "哪些活动还在报名",
    },
    {
      match: (value) => value.startsWith("/partners"),
      prompt: "哪些帖子申请多还没处理完",
    },
    {
      match: (value) => value.startsWith("/map"),
      prompt: "哪些地点的说明还不够",
    },
    {
      match: (value) => value === "/notifications" || value.startsWith("/settings/notifications"),
      prompt: "最近哪些通知最要紧",
    },
    {
      match: (value) => value === "/me",
      prompt: "今天先处理什么",
    },
  ];

  const matched = promptMap.find((item) => item.match(pathname));
  const prompt = matched?.prompt ?? "今天该看什么";

  return `/ai?focus=${encodeURIComponent(focus)}&prompt=${encodeURIComponent(prompt)}`;
}

export function SiteHeader({ viewer, children }: SiteHeaderProps) {
  const pathname = usePathname();
  const isLoggedIn = Boolean(viewer);
  const currentSection = getCurrentSection(pathname);
  const aiLink = getAiLink(pathname, currentSection.focus);

  const onSignOut = () => {
    signOut({ callbackUrl: "/" }).catch(() => undefined);
  };

  return (
    <div className="site-shell">
      <aside className="site-sidebar">
        <div className="site-sidebar-surface">
          <Link href="/" className="site-brand site-brand-sidebar">
            <span className="brand-mark">CH</span>
            <span className="brand-copy">
              <strong>校园互动平台</strong>
              <span>Campus Hub</span>
            </span>
          </Link>

          <section className="site-sidebar-section">
            <div className="site-sidebar-title">导航</div>
            <nav className="site-nav site-nav-vertical" aria-label="站点导航">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={active ? "site-nav-link site-nav-link-active" : "site-nav-link"}
                  >
                    <Icon size={16} strokeWidth={2.1} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <NotificationLink enabled={isLoggedIn} active={pathname === "/notifications"} />

              {viewer?.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className={pathname.startsWith("/admin") ? "site-nav-link site-nav-link-active" : "site-nav-link"}
                >
                  <ShieldCheck size={16} strokeWidth={2.1} />
                  <span>管理台</span>
                </Link>
              ) : null}
            </nav>
          </section>

          <section className="site-sidebar-section">
            <div className="site-sidebar-title">快捷操作</div>
            <div className="site-quick-grid">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} className="site-quick-card">
                    <Icon size={16} strokeWidth={2.1} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>

          <AiButlerPanel viewer={viewer} />
        </div>
      </aside>

      <div className="site-main-shell">
        <header className="site-topbar">
          <div className="site-topbar-copy">
            <span className="site-topbar-label">{currentSection.label}</span>
            <strong>{currentSection.headline}</strong>
            <p>{currentSection.description}</p>
            <div className="site-topbar-utility">
              <span className="type-badge type-badge-system">
                <Sparkles size={14} strokeWidth={2.1} />
                AI 在线
              </span>
              <div className="site-topbar-pill-row">
                <Link href={aiLink} className="site-topbar-pill">
                  <Bot size={14} strokeWidth={2.1} />
                  问问 AI
                </Link>
                <Link href={viewer ? "/notifications" : "/login?callbackUrl=/notifications"} className="site-topbar-pill">
                  <BellRing size={14} strokeWidth={2.1} />
                  {viewer ? "通知" : "登录后看通知"}
                </Link>
                <Link href={viewer ? "/me" : "/questions/new"} className="site-topbar-pill">
                  <UserRound size={14} strokeWidth={2.1} />
                  {viewer ? "我的页面" : "发问题"}
                </Link>
              </div>
            </div>
          </div>

          <div className="site-topbar-side">
            {viewer ? (
              <div className="site-account-card">
                <div className="site-account-head">
                  <span className={viewer.role === "ADMIN" ? "viewer-role viewer-role-admin-lite" : "viewer-role"}>
                    <UserRound size={14} strokeWidth={2.1} />
                    {getRoleLabel(viewer.role)}
                  </span>
                  <strong>{viewer.name ?? viewer.email ?? "已登录用户"}</strong>
                  <p>{viewer.email ?? "登录邮箱"}</p>
                </div>
                <div className="site-account-actions">
                  <Link href="/me" className="ghost-link">
                    我的页面
                  </Link>
                  <Link href="/settings/notifications" className="ghost-link">
                    <BellRing size={16} strokeWidth={2.1} />
                    通知设置
                  </Link>
                  <button type="button" className="ghost-link ghost-link-danger site-plain-button" onClick={onSignOut}>
                    退出登录
                  </button>
                </div>
              </div>
            ) : (
              <div className="site-account-card site-account-card-anonymous">
                <div className="site-account-head">
                  <span className="viewer-role viewer-role-neutral">游客模式</span>
                  <strong>登录后可看通知和记录</strong>
                  <p>登录后可以查看待办、通知和账号设置。</p>
                </div>
                <div className="site-account-actions">
                  <Link href="/login?callbackUrl=/" className="ghost-link ghost-link-primary">
                    去登录
                  </Link>
                  <Link href="/register?callbackUrl=/" className="ghost-link">
                    邮箱注册
                  </Link>
                </div>
              </div>
            )}
          </div>
        </header>

        <div className="site-content">{children}</div>
      </div>
    </div>
  );
}
