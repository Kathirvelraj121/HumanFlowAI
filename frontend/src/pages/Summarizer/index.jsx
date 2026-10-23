import { useState } from "react";
import { FileText } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { OptionGroup } from "@/components/Common/Field";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { InputPane } from "@/components/Editor/InputPane";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { Segmented } from "@/components/ui/segmented";
import { useDraft } from "@/hooks/useDraft";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { SUMMARY_LENGTHS, TOOL_BY_KEY } from "@/utils/constants";
import { formatNumber } from "@/utils/format";

const tool = TOOL_BY_KEY.summarizer;
const FORMATS = [{ value: "paragraph", label: "Paragraph" }, { value: "bullets", label: "Key points" }];

export default function Summarizer() {
  const [text, setText] = useDraft("summarizer");
  const [length, setLength] = useState("medium");
  const [format, setFormat] = useState("paragraph");
  const run = useToolMutation(aiService.summarize);
  const r = run.data;
  const output = r ? (format === "bullets" ? r.bullets.map((b) => `• ${b}`).join("\n") : r.summary) : "";

  return (
    <ToolLayout
      tool={tool}
      modelKey="summarizer"
      options={
        <>
          <OptionGroup label="Length"><Segmented aria-label="Length" options={SUMMARY_LENGTHS} value={length} onChange={setLength} /></OptionGroup>
          <OptionGroup label="Show as"><Segmented aria-label="Format" options={FORMATS} value={format} onChange={setFormat} /></OptionGroup>
        </>
      }
      input={
        <InputPane value={text} onChange={setText} onRun={() => run.mutate({ text, length, format })} running={run.isPending}
          runLabel="Summarize" runIcon={FileText} minWords={20} placeholder="Paste an article, report or notes (20 words or more)…" />
      }
      result={
        <ResultPanel
          title="Summary"
          loading={run.isPending}
          loadingLabel="Reading and condensing…"
          empty={!r}
          emptyIcon={FileText}
          emptyTitle="Your summary appears here"
          emptyDescription="Choose a length. You can switch between a paragraph and key points afterwards."
          badge={<EngineBadge engine={r?.engine} model={r?.model} durationMs={r?.duration_ms} />}
          actions={<><CopyButton text={output} /><ExportMenu content={output} title="Summary" /></>}
          footer={r && (
            <p className="tabular text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{formatNumber(r.stats_before.words)}</span> words down to{" "}
              <span className="font-medium text-foreground">{formatNumber(r.stats_after.words)}</span>, {Math.round(r.compression * 100)}% shorter
            </p>
          )}
        >
          {r && (
            <div className="space-y-5 px-6 py-5">
              {r.key_terms.length > 0 && (
                <div>
                  <h3 className="mb-2 text-[13px] font-semibold">Key terms</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {r.key_terms.map((t) => <span key={t} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">{t}</span>)}
                  </div>
                </div>
              )}
              {format === "bullets" ? (
                <ul className="hw-prose space-y-2.5">
                  {r.bullets.map((b, i) => (
                    <li key={i} className="flex gap-3"><span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-primary" />{b}</li>
                  ))}
                </ul>
              ) : (
                <p className="hw-prose">{r.summary}</p>
              )}
            </div>
          )}
        </ResultPanel>
      }
    />
  );
}
