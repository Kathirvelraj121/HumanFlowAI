import { cn } from "@/utils/cn";

export function Logo({ collapsed = false, className }) {
  return (
    <div className={cn("flex items-center gap-2.5 select-none", className)}>
      <span className="relative grid size-7 shrink-0 place-items-center rounded border border-amber-400/50 bg-gradient-to-br from-amber-500/20 via-[#0d0f16] to-sky-500/15 shadow-[0_0_16px_rgba(245,158,11,0.28)]">
        <svg viewBox="0 0 24 24" className="size-4 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M5 4v16M19 4v16M5 12h14" strokeLinecap="square" />
          <circle cx="12" cy="12" r="2.2" fill="#38bdf8" stroke="none" />
        </svg>
      </span>
      {!collapsed && (
        <span className="font-display text-[13px] font-extrabold uppercase tracking-[0.22em] text-white">
          HUMAN<span className="text-amber-400">FLOW</span>
        </span>
      )}
    </div>
  );
}
