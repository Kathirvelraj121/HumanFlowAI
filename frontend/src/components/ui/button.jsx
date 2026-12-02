import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded font-bold transition-all duration-100 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:     "border-2 border-[var(--ink)] bg-[var(--primary)] text-white shadow-[var(--shadow-ink-sm)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_var(--ink)] active:translate-x-px active:translate-y-px active:shadow-[1px_1px_0_var(--ink)]",
        brand:       "border-2 border-[var(--ink)] bg-[var(--panel-header)] text-[#f5e6a3] shadow-[var(--shadow-ink-sm)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_var(--ink)]",
        secondary:   "border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--shadow-ink-sm)] hover:bg-[var(--muted)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_var(--ink)]",
        ghost:       "border-2 border-transparent text-[var(--muted-foreground)] hover:border-[var(--border-light)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]",
        soft:        "border-2 border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white",
        destructive: "border-2 border-[var(--ink)] bg-[var(--danger)] text-white shadow-[var(--shadow-ink-sm)] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0_var(--ink)]",
        link:        "border-transparent text-[var(--primary)] underline-offset-4 hover:underline px-0 h-auto",
      },
      size: {
        default:   "h-8 px-4 text-[11px] uppercase tracking-wide",
        sm:        "h-7 px-3 text-[10px] uppercase tracking-wide",
        lg:        "h-9 px-5 text-[12px] uppercase tracking-wide",
        icon:      "size-8",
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
