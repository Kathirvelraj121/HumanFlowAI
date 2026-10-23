import { AnimatePresence, motion } from "framer-motion";
import { EmptyState } from "@/components/Common/EmptyState";
import { ResultSkeleton } from "@/components/Loader/Loader";
import { cn } from "@/utils/cn";

/** Right pane of every tool: header with badges/actions, then loading, empty or result content. */
export function ResultPanel({
  title = "Result", badge, actions, loading, loadingLabel, empty, emptyIcon, emptyTitle, emptyDescription,
  footer, children, className, bodyClassName,
}) {
  return (
    <section className={cn("flex h-[min(68vh,640px)] min-h-[420px] flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-soft", className)} aria-label={title} aria-busy={loading}>
      <div className="flex h-12 items-center justify-between gap-2 border-b border-border pl-5 pr-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <h2 className="text-[13.5px] font-semibold">{title}</h2>
          {!loading && !empty && badge}
        </div>
        {!loading && !empty && <div className="flex items-center gap-0.5">{actions}</div>}
      </div>
      <div className={cn("scrollbar-thin min-h-0 flex-1 overflow-y-auto", bodyClassName)}>
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div key="loading" className="px-6 py-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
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
      {footer && !loading && !empty && <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">{footer}</div>}
    </section>
  );
}
