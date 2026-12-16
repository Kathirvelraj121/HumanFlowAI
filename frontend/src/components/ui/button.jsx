import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-mono font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-amber-400/75 bg-gradient-to-b from-amber-500/28 to-amber-700/20 text-amber-50 shadow-[0_0_20px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] hover:border-amber-300 hover:from-amber-500/42 hover:to-amber-700/30 hover:shadow-[0_0_28px_rgba(245,158,11,0.45)] active:scale-[0.985]",
        brand:
          "border border-amber-400/85 bg-amber-500 text-[#050507] font-bold shadow-[0_0_24px_rgba(245,158,11,0.4)] hover:bg-amber-400 hover:shadow-[0_0_32px_rgba(251,191,36,0.6)] active:scale-[0.985]",
        secondary:
          "border border-white/15 bg-white/[0.04] text-zinc-100 hover:border-amber-400/45 hover:bg-white/[0.08] hover:text-amber-50",
        ghost:
          "border border-transparent text-zinc-400 hover:border-white/10 hover:bg-white/[0.05] hover:text-white",
        soft:
          "border border-sky-400/40 bg-sky-500/12 text-sky-200 hover:border-sky-300/70 hover:bg-sky-500/22",
        destructive:
          "border border-red-500/60 bg-red-500/15 text-red-200 hover:bg-red-500/28 hover:border-red-400",
        link:
          "border-transparent text-amber-400 underline-offset-4 hover:underline px-0 h-auto",
      },
      size: {
        default: "h-9 px-4 text-[11px] uppercase tracking-[0.12em]",
        sm: "h-7 px-3 text-[10px] uppercase tracking-[0.1em]",
        lg: "h-10 px-6 text-[12px] uppercase tracking-[0.14em]",
        icon: "size-9",
        "icon-sm": "size-7",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { buttonVariants };
