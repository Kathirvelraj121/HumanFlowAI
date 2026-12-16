import { cva } from "class-variance-authority";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] whitespace-nowrap [&_svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-amber-400/45 bg-amber-500/14 text-amber-200",
        accent: "border-sky-400/45 bg-sky-500/14 text-sky-200",
        success: "border-emerald-400/45 bg-emerald-500/14 text-emerald-200",
        warning: "border-amber-400/45 bg-amber-500/16 text-amber-200",
        danger: "border-red-400/45 bg-red-500/16 text-red-200",
        muted: "border-white/12 bg-white/[0.05] text-zinc-300",
        outline: "border-white/20 bg-transparent text-zinc-300",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
