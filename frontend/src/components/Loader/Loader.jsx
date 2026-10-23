import { LoaderCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

export function Spinner({ className }) {
  return <LoaderCircle className={cn("size-4 animate-spin", className)} aria-hidden />;
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Loading">
      <Spinner className="size-6 text-primary" />
    </div>
  );
}

/** Placeholder lines shown inside a result panel while a model runs. */
export function ResultSkeleton({ lines = 7, label = "Working on it…" }) {
  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-[13px] text-muted-foreground"><Spinner className="text-accent" /> {label}</p>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="h-3.5" style={{ width: `${[96, 88, 92, 74, 90, 83, 60][i % 7]}%` }} />
      ))}
    </div>
  );
}
