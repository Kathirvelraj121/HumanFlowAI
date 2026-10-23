import { useRef } from "react";
import { ClipboardPaste, CornerDownLeft, Eraser, FileUp, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { TextEditor } from "@/components/Editor/TextEditor";
import { TextStatsBar } from "@/components/Statistics/TextStatsBar";
import { Spinner } from "@/components/Loader/Loader";
import { ACCEPTED_FILES, useFileImport } from "@/hooks/useFileImport";
import { modKey, useHotkey } from "@/hooks/useHotkey";
import { MAX_CHARS, SAMPLE_TEXT } from "@/utils/constants";
import { textStats } from "@/utils/format";

/** Left pane of every tool: the editor, import/paste/clear, stats, and the run button. */
export function InputPane({
  value, onChange, onRun, running, runLabel, runIcon: RunIcon, runVariant = "default",
  placeholder, sample = SAMPLE_TEXT, minWords = 1, title = "Your text",
}) {
  const fileRef = useRef(null);
  const importer = useFileImport(onChange);
  const stats = textStats(value);
  const tooLong = stats.characters > MAX_CHARS;
  const canRun = !running && stats.words >= minWords && !tooLong;

  useHotkey("Enter", () => canRun && onRun(), { enabled: true });

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) onChange(t);
    } catch {
      toast.error("Clipboard access was blocked. Press " + modKey + " V in the editor instead.");
    }
  };

  const actions = (
    <div className="flex items-center gap-0.5">
      {!value && sample && (
        <Button variant="ghost" size="sm" onClick={() => onChange(sample)}><Lightbulb /> Try a sample</Button>
      )}
      <Tooltip content="Import .txt, .md, .docx or .pdf">
        <Button variant="ghost" size="icon-sm" onClick={() => fileRef.current?.click()} disabled={importer.isPending} aria-label="Import file">
          {importer.isPending ? <Spinner /> : <FileUp />}
        </Button>
      </Tooltip>
      <Tooltip content="Paste from clipboard">
        <Button variant="ghost" size="icon-sm" onClick={paste} aria-label="Paste"><ClipboardPaste /></Button>
      </Tooltip>
      <Tooltip content="Clear">
        <Button variant="ghost" size="icon-sm" onClick={() => onChange("")} disabled={!value} aria-label="Clear"><Eraser /></Button>
      </Tooltip>
      <input
        ref={fileRef} type="file" accept={ACCEPTED_FILES} hidden
        onChange={(e) => { const f = e.target.files?.[0]; if (f) importer.mutate(f); e.target.value = ""; }}
      />
    </div>
  );

  return (
    <section className="flex h-[min(68vh,640px)] min-h-[420px] flex-col overflow-hidden rounded-[20px] border border-border bg-surface shadow-soft" aria-label={title}>
      <div className="flex h-12 items-center justify-between gap-2 border-b border-border pl-5 pr-2.5">
        <h2 className="text-[13.5px] font-semibold">{title}</h2>
        {actions}
      </div>
      <TextEditor value={value} onChange={onChange} placeholder={placeholder} toolbar ariaLabel={title} />
      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
        <TextStatsBar stats={stats} max={MAX_CHARS} className="min-w-0" />
        <Button variant={runVariant} onClick={onRun} disabled={!canRun} className="ml-auto min-w-32 shrink-0">
          {running ? <Spinner /> : RunIcon && <RunIcon />}
          {running ? "Working…" : runLabel}
          {!running && <kbd className="ml-1 hidden items-center gap-0.5 rounded-md bg-white/15 px-1.5 py-0.5 text-[10.5px] font-medium sm:inline-flex">{modKey}<CornerDownLeft className="!size-3" /></kbd>}
        </Button>
      </div>
    </section>
  );
}
