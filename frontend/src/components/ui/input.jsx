import { cn } from "@/utils/cn";

export const fieldClass =
  "w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-foreground placeholder:text-subtle shadow-[0_1px_2px_rgb(15_23_42/0.03)] transition-[border,box-shadow] outline-none focus-visible:outline-none focus:border-primary focus:ring-4 focus:ring-primary/12 disabled:opacity-50";

export function Input({ className, ...props }) {
  return <input className={cn(fieldClass, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(fieldClass, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}
