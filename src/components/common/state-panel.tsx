import Link from "next/link";
import { Inbox, LoaderCircle, OctagonAlert, ShieldAlert } from "lucide-react";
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
    return {
      badge: "加载中",
      className: "state-loading",
      Icon: LoaderCircle,
    };
  }

  if (variant === "error") {
    return {
      badge: "请求失败",
      className: "state-error",
      Icon: OctagonAlert,
    };
  }

  if (variant === "forbidden") {
    return {
      badge: "无权限访问",
      className: "state-forbidden",
      Icon: ShieldAlert,
    };
  }

  return {
    badge: "暂无数据",
    className: "state-empty",
    Icon: Inbox,
  };
}

export function StatePanel({
  variant,
  title,
  description,
  actionLabel,
  actionHref,
  actions,
}: StatePanelProps) {
  const meta = getVariantMeta(variant);
  const Icon = meta.Icon;

  return (
    <section className={`state-panel ${meta.className}`}>
      <div className="state-header">
        <span className="state-icon">
          <Icon size={18} strokeWidth={2.1} />
        </span>
        <div>
          <p className="state-badge">{meta.badge}</p>
          <h3 className="state-title">{title}</h3>
        </div>
      </div>
      {description ? <p className="state-description">{description}</p> : null}
      {actionLabel && actionHref ? (
        <div className="row">
          <Link href={actionHref}>{actionLabel}</Link>
        </div>
      ) : null}
      {actions ? <div className="row">{actions}</div> : null}
    </section>
  );
}
