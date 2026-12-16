import { cn } from "@/utils/cn";

const HUD_TINTS = {
  primary: "border-amber-400/45 bg-amber-500/12 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)]",
  accent: "border-sky-400/45 bg-sky-500/12 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]",
  success: "border-emerald-400/45 bg-emerald-500/12 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.2)]",
  warning: "border-amber-400/45 bg-amber-500/14 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)]",
  danger: "border-red-400/45 bg-red-500/12 text-red-300 shadow-[0_0_20px_rgba(239,68,68,0.2)]",
};

export function PageHeader({ icon: Icon, tint = "primary", title, description, actions, className }) {
  return (
    <header className={cn("mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5", className)}>
      <div className="flex items-center gap-3.5">
        {Icon && (
          <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg border", HUD_TINTS[tint] || HUD_TINTS.primary)}>
            <Icon className="size-5" />
          </span>
        )}
        <div>
          <h1 className="font-display text-lg font-extrabold uppercase tracking-[0.14em] text-white sm:text-xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 font-mono text-xs leading-relaxed text-zinc-400">
              {description}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}
