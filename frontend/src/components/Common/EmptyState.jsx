import { cn } from "@/utils/cn";

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {Icon && (
        <span className="mb-4 grid size-12 place-items-center rounded-xl border border-dashed border-white/16 bg-white/[0.03] text-amber-400/75">
          <Icon className="size-5" />
        </span>
      )}
      <p className="font-display text-xs font-bold uppercase tracking-[0.14em] text-zinc-200">{title}</p>
      {description && <p className="mt-1.5 max-w-[36ch] font-mono text-[12px] text-zinc-400">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
