import { cn } from "@/utils/cn";

export const fieldClass =
  "w-full rounded-lg border border-white/12 bg-[#07080c]/90 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500 shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)] transition-[border-color,box-shadow,background-color] outline-none focus-visible:outline-none focus:border-amber-400/70 focus:bg-[#0a0b10] focus:ring-2 focus:ring-amber-500/20 disabled:opacity-45";

export function Input({ className, ...props }) {
  return <input className={cn(fieldClass, "h-10 font-mono text-[13px]", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(fieldClass, "min-h-24 py-3 leading-relaxed", className)} {...props} />;
}
