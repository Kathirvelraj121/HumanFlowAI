import { cn } from "@/utils/cn";
import { TINTS } from "@/utils/constants";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({ icon: Icon, label, value, detail, tint = "primary", loading, className }) {
  return (
    <div className={cn("rounded-[20px] border border-border bg-surface p-5 shadow-soft", className)}>
      <div className="flex items-center justify-between">
        <p className="text-[13px] text-muted-foreground">{label}</p>
        {Icon && <span className={cn("grid size-8 place-items-center rounded-[10px]", TINTS[tint])}><Icon className="size-4" /></span>}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-24" />
      ) : (
        <p className="tabular mt-2 text-[28px] font-semibold leading-none tracking-[-0.03em] text-foreground">{value}</p>
      )}
      {detail && <p className="mt-2 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}
