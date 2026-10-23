import logo from "@/assets/images/logo.svg";
import { cn } from "@/utils/cn";

export function Logo({ collapsed = false, className }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <img src={logo} alt="" className="size-8 shrink-0 rounded-[10px] shadow-glow" />
      {!collapsed && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
          HumanWrite <span className="text-muted-foreground font-medium">AI</span>
        </span>
      )}
    </div>
  );
}
