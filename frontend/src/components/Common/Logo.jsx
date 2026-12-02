import logo from "@/assets/images/logo.svg";
import { cn } from "@/utils/cn";

export function Logo({ collapsed = false, className }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <img src={logo} alt="" className="size-6 shrink-0 rounded border-2 border-[var(--ink)] shadow-[var(--shadow-ink-sm)]" />
      {!collapsed && (
        <span className="text-[12px] font-black uppercase tracking-widest text-[var(--foreground)]">
          Human<span className="text-[var(--primary)]">Write</span>
        </span>
      )}
    </div>
  );
}
