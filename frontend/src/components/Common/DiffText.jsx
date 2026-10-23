import { useMemo } from "react";
import { diffWords } from "@/utils/diff";
import { cn } from "@/utils/cn";

/** Renders `after` with words that differ from `before` highlighted. */
export function DiffText({ before, after, className }) {
  const tokens = useMemo(() => diffWords(before, after), [before, after]);
  return (
    <div className={cn("hw-prose whitespace-pre-wrap", className)}>
      {tokens.map((t, i) =>
        t.changed ? (
          <mark key={i} className="rounded-[4px] bg-primary-soft px-0.5 text-primary [box-decoration-break:clone]">{t.text}</mark>
        ) : (
          <span key={i}>{t.text}</span>
        ),
      )}
    </div>
  );
}
