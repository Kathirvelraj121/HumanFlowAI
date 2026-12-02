import { Label } from "@/components/ui/label";
import { cn } from "@/utils/cn";

export function Field({ label, htmlFor, hint, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && <Label htmlFor={htmlFor}>{label}</Label>}
      {children}
      {hint && <p className="text-xs text-[var(--muted-foreground)]">{hint}</p>}
    </div>
  );
}

export function OptionGroup({ label, children, className }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="whitespace-nowrap text-[10px] font-black uppercase tracking-widest text-[var(--muted-foreground)]">
        {label}
      </span>
      {children}
    </div>
  );
}
