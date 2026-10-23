import { motion } from "framer-motion";
import { cn } from "@/utils/cn";

/**
 * The human-score meter: a single blue→purple bar used by the Humanizer and
 * AI Detector. `before` (optional) renders as a ghost marker for comparison.
 *
 * When `showSplit` is true (Humanizer's standalone row) it renders a two-column
 * before/after layout so both scores are visible side by side.
 */
export function ScoreMeter({ value, before, label = "Human score", caption, className, showSplit = false }) {
  const pct = Math.round((value ?? 0) * 100);
  const beforePct = before != null ? Math.round(before * 100) : null;
  const delta = beforePct != null ? pct - beforePct : null;

  if (showSplit && beforePct != null) {
    return (
      <div className={cn("rounded-[14px] border border-border bg-muted/40 p-5", className)}>
        {/* Header row */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
          <span className={cn("tabular rounded-full px-2.5 py-1 text-xs font-medium", delta >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {delta >= 0 ? "+" : ""}{delta} pts improvement
          </span>
        </div>

        {/* Before / After columns */}
        <div className="grid grid-cols-2 gap-6">
          {/* Before */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle">Before</p>
            <p className="tabular text-[28px] font-semibold leading-none tracking-[-0.03em]">
              {beforePct}<span className="text-base text-muted-foreground">%</span>
            </p>
            <div className="relative mt-3 h-2 rounded-full bg-border/70">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-muted-foreground/30"
                style={{ width: `${beforePct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-subtle">
              <span>Reads as AI</span>
              <span>Reads as human</span>
            </div>
          </div>

          {/* After */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-subtle">After</p>
            <p className="tabular text-[28px] font-semibold leading-none tracking-[-0.03em]">
              {pct}<span className="text-base text-muted-foreground">%</span>
            </p>
            <div className="relative mt-3 h-2 rounded-full bg-border/70">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full bg-brand-gradient"
                initial={{ width: `${beforePct}%` }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-subtle">
              <span>Reads as AI</span>
              <span>Reads as human</span>
            </div>
          </div>
        </div>

        {caption && <p className="mt-4 text-xs text-muted-foreground">{caption}</p>}
      </div>
    );
  }

  // Default compact layout (AI Detector and single-score use)
  return (
    <div className={cn("rounded-[14px] border border-border bg-muted/40 p-4", className)}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted-foreground">{label}</p>
          <p className="tabular mt-1 text-[30px] font-semibold leading-none tracking-[-0.03em]">
            {pct}<span className="text-lg text-muted-foreground">%</span>
          </p>
        </div>
        {delta != null && (
          <span className={cn("tabular rounded-full px-2.5 py-1 text-xs font-medium", delta >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
            {delta >= 0 ? "+" : ""}{delta} pts from {beforePct}%
          </span>
        )}
      </div>
      <div className="relative mt-4 h-2.5 rounded-full bg-border/70">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-brand-gradient"
          initial={{ width: beforePct != null ? `${beforePct}%` : 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
        {beforePct != null && (
          <span className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-foreground/40" style={{ left: `${beforePct}%` }} title={`Before: ${beforePct}%`} />
        )}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-subtle">
        <span>Reads as AI</span>
        <span>Reads as human</span>
      </div>
      {caption && <p className="mt-3 text-xs text-muted-foreground">{caption}</p>}
    </div>
  );
}
