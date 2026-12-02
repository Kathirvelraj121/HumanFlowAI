import { AnimatePresence, motion } from "framer-motion";
import { EmptyState } from "@/components/Common/EmptyState";
import { ResultSkeleton } from "@/components/Loader/Loader";
import { cn } from "@/utils/cn";

export function ResultPanel({
  title = "Result", badge, actions, loading, loadingLabel, empty, emptyIcon, emptyTitle, emptyDescription,
  footer, children, className, bodyClassName,
}) {
  return (
    <section
      className={cn("flex h-[min(68vh,640px)] min-h-[420px] flex-col overflow-hidden rounded border-[3px] border-[var(--ink)] bg-[var(--surface)] shadow-[var(--shadow-ink)]", className)}
      aria-label={title} aria-busy={loading}
    >
      {/* Dark purple header bar */}
      <div className="panel-header flex h-10 items-center justify-between gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-[#f5e6a3]">📜 {title}</h2>
          {!loading && !empty && badge && (
            <span className="rounded border border-[var(--gold)]/50 bg-[var(--gold)]/25 px-1.5 py-0.5 text-[9px] font-black uppercase text-[var(--gold)]">
              {badge}
            </span>
          )}
        </div>
        {!loading && !empty && <div className="flex items-center gap-1">{actions}</div>}
      </div>

      {/* Body */}
      <div className={cn("scrollbar-thin min-h-0 flex-1 overflow-y-auto", bodyClassName)}>
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div key="loading" className="px-5 py-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ResultSkeleton label={loadingLabel} />
            </motion.div>
          ) : empty ? (
            <motion.div key="empty" className="grid h-full place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDescription} />
            </motion.div>
          ) : (
            <motion.div key="result" className="h-full" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {children}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      {footer && !loading && !empty && (
        <div className="flex items-center justify-between gap-3 border-t-2 border-[var(--border-light)] bg-[var(--muted)] px-3 py-2">
          {footer}
        </div>
      )}
    </section>
  );
}
