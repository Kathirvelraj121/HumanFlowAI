import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/utils/cn";

export function ToolCard({ tool, className }) {
  const Icon = tool.icon;
  return (
    <Link
      to={tool.path}
      className={cn(
        "group relative flex items-start gap-3.5 overflow-hidden rounded-xl border border-white/12 bg-gradient-to-b from-[#11131b]/95 to-[#090a0e]/98 p-4 transition-all hover:border-amber-400/50 hover:shadow-[0_0_28px_rgba(245,158,11,0.16)]",
        className,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-amber-400/35 bg-amber-500/10 text-amber-300 transition-colors group-hover:border-amber-400/70 group-hover:bg-amber-500/20">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-white group-hover:text-amber-200">
            {tool.label}
          </h3>
          <ArrowUpRight className="size-3.5 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amber-400" />
        </div>
        <p className="mt-1 font-mono text-[11px] leading-relaxed text-zinc-400">{tool.blurb}</p>
      </div>
    </Link>
  );
}
