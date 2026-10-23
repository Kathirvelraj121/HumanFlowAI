import { cn } from "@/utils/cn";

export function Card({ className, ...props }) {
  return <div className={cn("rounded-[20px] border border-border bg-surface shadow-soft", className)} {...props} />;
}
export function CardHeader({ className, ...props }) {
  return <div className={cn("flex items-start justify-between gap-4 px-6 pt-5", className)} {...props} />;
}
export function CardTitle({ className, ...props }) {
  return <h3 className={cn("text-[15px] font-semibold text-foreground", className)} {...props} />;
}
export function CardDescription({ className, ...props }) {
  return <p className={cn("text-[13px] text-muted-foreground", className)} {...props} />;
}
export function CardContent({ className, ...props }) {
  return <div className={cn("px-6 py-5", className)} {...props} />;
}
export function CardFooter({ className, ...props }) {
  return <div className={cn("flex items-center gap-3 border-t border-border px-6 py-3", className)} {...props} />;
}
