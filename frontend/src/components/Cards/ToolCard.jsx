import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { TINTS } from "@/utils/constants";
import { cn } from "@/utils/cn";

export function ToolCard({ tool, state, compact = false }) {
  if (compact) {
    return (
      <Link to={tool.path} state={state} className="group flex h-11 items-center gap-3 rounded-[12px] px-2.5 transition-colors hover:bg-muted">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-[10px]", TINTS[tool.tint])}><tool.icon className="size-4" /></span>
        <span className="flex-1 text-[13.5px] font-medium text-foreground">{tool.label}</span>
        <ArrowRight className="size-3.5 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
      </Link>
    );
  }
  return (
    <Link
      to={tool.path}
      state={state}
      className="group flex items-start gap-3 rounded-[16px] border border-border bg-surface p-3.5 transition-[border,box-shadow] hover:border-primary/30 hover:shadow-soft"
    >
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-[11px]", TINTS[tool.tint])}>
        <tool.icon className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1 text-[13.5px] font-medium text-foreground">
          {tool.label}
          <ArrowRight className="size-3.5 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
        </span>
        {!compact && <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{tool.blurb}</span>}
      </span>
    </Link>
  );
}
