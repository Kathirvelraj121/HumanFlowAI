import { TINTS } from "@/utils/constants";
import { cn } from "@/utils/cn";

const PAPER_TINTS = {
  primary: "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]",
  accent:  "border-[var(--accent)]  bg-[var(--accent-soft)]  text-[var(--accent)]",
  success: "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]",
  warning: "border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]",
  danger:  "border-[var(--danger)]  bg-[var(--danger-soft)]  text-[var(--danger)]",
};

export function PageHeader({ icon: Icon, tint = "primary", title, description, actions, className }) {
  return (
    <header className={cn("mb-5 flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="flex items-center gap-3">
        {Icon && (
          <span className={cn("grid size-9 place-items-center rounded border-2 border-[var(--ink)] shadow-[var(--shadow-ink-sm)]", PAPER_TINTS[tint])}>
            <Icon className="size-4" />
          </span>
        )}
        <div>
          <h1 className="text-[18px] font-black leading-tight text-white tracking-tight">{title}</h1>
          {description && <p className="mt-0.5 text-[12px] font-medium text-white/65">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
