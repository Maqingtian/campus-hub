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
    headline: "社区首页",
    description: "热点、待办和最新动态都会先落在这里。",
    focus: "dashboard",
  },
  {
    href: "/questions",
    label: "问答",
    icon: MessageSquareText,
    headline: "问答社区",
    description: "课程问题、校园经验和日常求助都能在这里继续聊下去。",
    focus: "questions",
  },
  {
    href: "/activities",
    label: "活动",
    icon: CalendarRange,
    headline: "活动广场",
    description: "从发现活动到报名参加，节奏都放在同一个地方。",
    focus: "activities",
  },
  {
    href: "/partners",
    label: "搭子",
    icon: UsersRound,
    headline: "搭子匹配",
    description: "发需求、收申请、等结果，都能看得明明白白。",
    focus: "partners",
  },
  {
    href: "/map",
    label: "地图",
    icon: MapPinned,
    headline: "校园地图",
    description: "地点、窗口和路线经验会慢慢沉淀成一张真正好用的地图。",
    focus: "map",
  },
  {
    href: "/ai",
    label: "AI 助手",
    icon: Bot,
    headline: "AI 助手",
    description: "帮你先读内容、理清提醒，再决定下一步。",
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
      label: "当前页面",
      headline: "通知中心",
      description: "重要提醒和最近消息都会先汇到这里。",
      focus: "notifications",
    };
  }

  if (pathname === "/me") {
    return {
      label: "当前页面",
      headline: "我的工作台",
      description: "跟你有关的问题、活动、搭子和账号设置都集中在这里。",
      focus: "workspace",
    };
  }

  if (pathname.startsWith("/settings/notifications")) {
    return {
      label: "当前页面",
      headline: "通知设置",
      description: "把邮箱提醒和分类订阅调到你刚好舒服的程度。",
      focus: "notifications",
    };
  }

  if (pathname.startsWith("/login")) {
    return {
      label: "当前页面",
      headline: "登录",
      description: "登录后，提醒、工作台和个人记录都会接起来。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/register")) {
    return {
      label: "当前页面",
      headline: "注册",
      description: "用一个常用邮箱把你的校园账号建立起来。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/forgot-password") || pathname.startsWith("/reset-password")) {
    return {
      label: "当前页面",
      headline: "找回账号",
      description: "把账号重新接回来，不耽误继续使用。",
      focus: "auth",
    };
  }

  if (pathname.startsWith("/admin")) {
    return {
      label: "当前页面",
      headline: "管理台",
      description: "处理内容、查看记录和确认系统状态都在这里。",
      focus: "admin",
    };
  }

  const matched = navItems.find(
    (item) => pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href)),
  );

  return {
    label: "当前页面",
    headline: matched?.headline ?? navItems[0].headline,
    description: matched?.description ?? navItems[0].description,
    focus: matched?.focus ?? navItems[0].focus,
  };
}

function getAiLink(pathname: string, focus: string) {
  const promptMap: Array<{ match: (value: string) => boolean; prompt: string }> = [
    {
      match: (value) => value.startsWith("/questions"),
      prompt: "结合当前问答内容，帮我找出最值得先回答的问题。",
    },
    {
      match: (value) => value.startsWith("/activities"),
      prompt: "根据现在的活动安排，帮我看看哪些活动值得先关注。",
    },
    {
      match: (value) => value.startsWith("/partners"),
      prompt: "根据现在的搭子需求，帮我看看哪些方向最值得继续发。",
    },
    {
      match: (value) => value.startsWith("/map"),
      prompt: "根据当前地图内容，帮我整理下一批值得补充的地点。",
    },
    {
      match: (value) => value === "/notifications" || value.startsWith("/settings/notifications"),
      prompt: "请把我现在最要紧的提醒整理成一份待办。",
    },
    {
      match: (value) => value === "/me",
      prompt: "根据我的工作台内容，帮我排一下今天先做什么。",
    },
  ];

  const matched = promptMap.find((item) => item.match(pathname));
  const prompt = matched?.prompt ?? "结合首页动态，帮我看看现在最值得先做什么。";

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
                AI 助手在线
              </span>
              <div className="site-topbar-pill-row">
                <Link href={aiLink} className="site-topbar-pill">
                  <Bot size={14} strokeWidth={2.1} />
                  让 AI 先看
                </Link>
                <Link href={viewer ? "/notifications" : "/login?callbackUrl=/notifications"} className="site-topbar-pill">
                  <BellRing size={14} strokeWidth={2.1} />
                  {viewer ? "通知中心" : "登录后查看通知"}
                </Link>
                <Link href={viewer ? "/me" : "/questions/new"} className="site-topbar-pill">
                  <UserRound size={14} strokeWidth={2.1} />
                  {viewer ? "我的工作台" : "去发一个问题"}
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
                  <p>{viewer.email ?? "当前会话账号"}</p>
                </div>
                <div className="site-account-actions">
                  <Link href="/me" className="ghost-link">
                    我的工作台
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
                  <strong>登录后继续查看你的通知和记录</strong>
                  <p>登录后可以查看个人待办、通知、工作台和账号设置。</p>
                </div>
                <div className="site-account-actions">
                  <Link href="/login?callbackUrl=/" className="ghost-link ghost-link-primary">
                    前往登录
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
