import { cva } from "class-variance-authority";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded border-2 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default:  "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]",
        accent:   "border-[var(--accent)]  bg-[var(--accent-soft)]  text-[var(--accent)]",
        success:  "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]",
        warning:  "border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]",
        danger:   "border-[var(--danger)]  bg-[var(--danger-soft)]  text-[var(--danger)]",
        muted:    "border-[var(--border-light)] bg-[var(--muted)] text-[var(--muted-foreground)]",
        outline:  "border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--muted-foreground)] shadow-[var(--shadow-ink-sm)]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
