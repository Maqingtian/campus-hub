"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const adminTabs = [
  { href: "/admin", label: "总览" },
  { href: "/admin/questions", label: "问题管理" },
  { href: "/admin/answers", label: "回答管理" },
  { href: "/admin/activities", label: "活动管理" },
  { href: "/admin/logs", label: "操作日志" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav" aria-label="管理台导航">
      {adminTabs.map((item) => {
        const active = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "admin-nav-link admin-nav-link-active" : "admin-nav-link"}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
