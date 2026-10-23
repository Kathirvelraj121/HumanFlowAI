import { formatNumber } from "@/utils/format";
import { cn } from "@/utils/cn";
import { useSettings } from "@/context/SettingsContext";

/** Compact word / character / sentence / reading-time row for panel footers. */
export function TextStatsBar({ stats, max, className, force = false }) {
  const { settings } = useSettings();
  if (!stats || (!settings.show_statistics && !force)) return null;
  const over = max && stats.characters > max;
  const items = [
    [formatNumber(stats.words), stats.words === 1 ? "word" : "words"],
    [formatNumber(stats.sentences), stats.sentences === 1 ? "sentence" : "sentences"],
    [stats.reading_time < 1 ? "<1" : stats.reading_time, "min read"],
  ];
  return (
    <div className={cn("tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {items.map(([v, l]) => (
        <span key={l}><span className="font-medium text-foreground">{v}</span> {l}</span>
      ))}
      {max && (
        <span className={cn(over && "font-medium text-danger")}>
          {formatNumber(stats.characters)} / {formatNumber(max)} characters
        </span>
      )}
    </div>
  );
}
