import { Label } from "@/components/ui/label";
import { cn } from "@/utils/cn";

export function Field({ label, htmlFor, hint, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <Label htmlFor={htmlFor}>{label}</Label>}
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** A labelled group inside the tool options bar. */
export function OptionGroup({ label, children, className }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span className="whitespace-nowrap text-[13px] text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
