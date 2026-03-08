import Link from "next/link";
import type { ReactNode } from "react";

type StateVariant = "loading" | "empty" | "error" | "forbidden";

type StatePanelProps = {
  variant: StateVariant;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  actions?: ReactNode;
};

function getVariantMeta(variant: StateVariant) {
  if (variant === "loading") {
    return { badge: "加载中", className: "state-loading" };
  }
  if (variant === "error") {
    return { badge: "请求失败", className: "state-error" };
  }
  if (variant === "forbidden") {
    return { badge: "权限受限", className: "state-forbidden" };
  }
  return { badge: "暂无数据", className: "state-empty" };
}

// 统一状态面板，用于加载、空列表、错误与无权限四类场景。
export function StatePanel({
  variant,
  title,
  description,
  actionLabel,
  actionHref,
  actions,
}: StatePanelProps) {
  const meta = getVariantMeta(variant);

  return (
    <section className={`state-panel ${meta.className}`}>
      <p className="state-badge">{meta.badge}</p>
      <h3 className="state-title">{title}</h3>
      {description && <p className="state-description">{description}</p>}
      {actionLabel && actionHref && (
        <div className="row">
          <Link href={actionHref}>{actionLabel}</Link>
        </div>
      )}
      {actions && <div className="row">{actions}</div>}
    </section>
  );
}
