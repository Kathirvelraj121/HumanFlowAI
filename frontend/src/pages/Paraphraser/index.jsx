import { useState } from "react";
import { Highlighter, Repeat2, RotateCcw } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { OptionGroup } from "@/components/Common/Field";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { DiffText } from "@/components/Common/DiffText";
import { InputPane } from "@/components/Editor/InputPane";
import { TextEditor } from "@/components/Editor/TextEditor";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { TextStatsBar } from "@/components/Statistics/TextStatsBar";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { Tooltip } from "@/components/ui/tooltip";
import { useSettings } from "@/context/SettingsContext";
import { useDraft } from "@/hooks/useDraft";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { PARAPHRASE_MODES, TOOL_BY_KEY } from "@/utils/constants";
import { textStats } from "@/utils/format";
import { cn } from "@/utils/cn";

const tool = TOOL_BY_KEY.paraphraser;
const VARIATIONS = [1, 2, 3].map((v) => ({ value: v, label: String(v) }));

export default function Paraphraser() {
  const { settings } = useSettings();
  const [text, setText] = useDraft("paraphraser");
  const [mode, setMode] = useState(null);
  const [variations, setVariations] = useState(1);
  const [synonyms, setSynonyms] = useState(50);
  const [active, setActive] = useState(0);
  const [outputs, setOutputs] = useState([]);
  const [showDiff, setShowDiff] = useState(true);
  const run = useToolMutation(aiService.paraphrase, { onSuccess: (d) => { setOutputs(d.variations); setActive(0); } });
  const result = run.data;
  const activeMode = mode ?? settings.default_paraphrase_mode;
  const output = outputs[active] ?? "";

  const submit = () => run.mutate({ text, mode: activeMode, variations, synonym_level: synonyms });

  return (
    <ToolLayout
      tool={tool}
      modelKey="paraphrase"
      options={
        <>
          <OptionGroup label="Mode">
            <Segmented aria-label="Mode" options={PARAPHRASE_MODES} value={activeMode} onChange={setMode} />
          </OptionGroup>
          <OptionGroup label="Versions">
            <Segmented aria-label="Number of versions" options={VARIATIONS} value={variations} onChange={setVariations} />
          </OptionGroup>
          <OptionGroup label="Word changes" className="min-w-56 flex-1">
            <Slider value={[synonyms]} onValueChange={([v]) => setSynonyms(v)} min={0} max={100} step={5} className="max-w-48" aria-label="Word changes" />
            <span className="tabular w-16 text-xs text-muted-foreground">{synonyms < 34 ? "Few" : synonyms < 67 ? "Some" : "Many"}</span>
          </OptionGroup>
        </>
      }
      input={
        <InputPane value={text} onChange={setText} onRun={submit} running={run.isPending}
          runLabel="Paraphrase" runIcon={Repeat2} placeholder="Paste a sentence or a few paragraphs…" />
      }
      result={
        <ResultPanel
          title="Paraphrased text"
          loading={run.isPending}
          loadingLabel="Rephrasing sentence by sentence…"
          empty={!result}
          emptyIcon={Repeat2}
          emptyTitle="Your paraphrase appears here"
          emptyDescription="Changed words are highlighted so you can review them."
          badge={<EngineBadge engine={result?.engine} model={result?.model} durationMs={result?.duration_ms} />}
          actions={
            <>
              <Tooltip content={showDiff ? "Edit text" : "Highlight changes"}>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowDiff((v) => !v)} aria-pressed={showDiff} aria-label="Highlight changes" className={showDiff ? "bg-primary-soft text-primary" : ""}><Highlighter /></Button>
              </Tooltip>
              <CopyButton text={output} />
              <ExportMenu content={output} title="Paraphrased text" />
            </>
          }
          footer={
            <>
              <TextStatsBar stats={textStats(output)} />
              <Button variant="ghost" size="sm" onClick={() => { setText(output); run.reset(); }}><RotateCcw /> Use as input</Button>
            </>
          }
        >
          {result && (
            <div className="flex h-full flex-col">
              {outputs.length > 1 && (
                <div className="flex gap-1.5 px-5 pt-4" role="tablist" aria-label="Versions">
                  {outputs.map((_, i) => (
                    <button key={i} role="tab" aria-selected={active === i} onClick={() => setActive(i)}
                      className={cn("h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors", active === i ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground")}>
                      Version {i + 1}
                    </button>
                  ))}
                </div>
              )}
              {showDiff ? (
                <div className="px-6 py-5"><DiffText before={run.variables?.text} after={output} /></div>
              ) : (
                <TextEditor key={active} value={output} onChange={(v) => setOutputs((o) => o.map((x, i) => (i === active ? v : x)))} ariaLabel="Paraphrased text" />
              )}
            </div>
          )}
        </ResultPanel>
      }
    />
  );
}
