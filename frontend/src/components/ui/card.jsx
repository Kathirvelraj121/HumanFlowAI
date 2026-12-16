import { cn } from "@/utils/cn";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-white/12 bg-gradient-to-b from-[#101219]/95 to-[#090a0e]/98 shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-md transition-colors hover:border-white/20",
        "before:pointer-events-none before:absolute before:inset-x-6 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-amber-400/35 before:to-transparent",
        className,
      )}
      {...props}
    />
  );
}
export function CardHeader({ className, ...props }) {
  return <div className={cn("flex items-start justify-between gap-4 border-b border-white/[0.06] px-6 py-4", className)} {...props} />;
}
export function CardTitle({ className, ...props }) {
  return <h3 className={cn("font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white", className)} {...props} />;
}
export function CardDescription({ className, ...props }) {
  return <p className={cn("mt-1 font-mono text-[11.5px] leading-relaxed text-zinc-400", className)} {...props} />;
}
export function CardContent({ className, ...props }) {
  return <div className={cn("px-6 py-5", className)} {...props} />;
}
export function CardFooter({ className, ...props }) {
  return <div className={cn("flex items-center gap-3 border-t border-white/[0.07] px-6 py-3", className)} {...props} />;
}
