import { FileText, Star } from "lucide-react";
import { TINTS, TOOL_BY_KEY, TOOL_LABELS } from "@/utils/constants";
import { timeAgo, pluralize } from "@/utils/format";
import { cn } from "@/utils/cn";

/** One saved document in a list (dashboard recents, history). */
export function DocumentRow({ doc, onOpen, actions, showPreview = true }) {
  const tool = TOOL_BY_KEY[doc.tool];
  const Icon = tool?.icon ?? FileText;
  const label = tool?.label ?? TOOL_LABELS[doc.tool] ?? doc.tool;
  return (
    <div className="group flex items-center gap-3.5 rounded-[14px] px-3 py-2.5 transition-colors hover:bg-muted/60">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-[11px]", tool ? TINTS[tool.tint] : "bg-muted text-muted-foreground")}>
        <Icon className="size-4" />
      </span>
      <button onClick={() => onOpen?.(doc)} className="min-w-0 flex-1 text-left">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13.5px] font-medium text-foreground">{doc.title}</span>
          {doc.is_favorite && <Star className="size-3.5 shrink-0 fill-warning text-warning" aria-label="Favorite" />}
        </span>
        {showPreview && <span className="mt-0.5 block truncate text-xs text-muted-foreground">{doc.preview}</span>}
      </button>
      <div className="hidden shrink-0 text-right text-xs text-muted-foreground sm:block">
        <p>{label}</p>
        <p className="tabular text-subtle">{pluralize(doc.word_count, "word")}, {timeAgo(doc.created_at)}</p>
      </div>
      {actions}
    </div>
  );
}
