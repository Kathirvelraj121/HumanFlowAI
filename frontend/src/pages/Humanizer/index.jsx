import { useState } from "react";
import { useNavigate } from "react-router";
import { Highlighter, RotateCcw, ScanSearch, WandSparkles } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { OptionGroup } from "@/components/Common/Field";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { DiffText } from "@/components/Common/DiffText";
import { InputPane } from "@/components/Editor/InputPane";
import { TextEditor } from "@/components/Editor/TextEditor";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { ScoreMeter } from "@/components/Statistics/ScoreMeter";
import { TextStatsBar } from "@/components/Statistics/TextStatsBar";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { useSettings } from "@/context/SettingsContext";
import { useDraft } from "@/hooks/useDraft";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { HUMANIZER_MODES, STRENGTHS, TOOL_BY_KEY } from "@/utils/constants";
import { formatNumber, textStats } from "@/utils/format";

const tool = TOOL_BY_KEY.humanizer;

export default function Humanizer() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const [text, setText] = useDraft("humanizer");
  const [mode, setMode] = useState(null);
  const [strength, setStrength] = useState(2);
  const [keywords, setKeywords] = useState("");
  const [output, setOutput] = useState("");
  const [showDiff, setShowDiff] = useState(false);
  const run = useToolMutation(aiService.humanize, { onSuccess: (d) => setOutput(d.output) });
  const result = run.data;
  const activeMode = mode ?? settings.default_humanizer_mode;

  const submit = () =>
    run.mutate({
      text, mode: activeMode, strength,
      preserve_keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean),
    });

  return (
    <ToolLayout
      tool={tool}
      modelKey="humanizer"
      options={
        <>
          <OptionGroup label="Tone">
            <Select value={activeMode} onValueChange={setMode}>
              <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                {HUMANIZER_MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value} description={m.hint}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </OptionGroup>
          <OptionGroup label="Rewrite">
            <Segmented aria-label="Rewrite strength" options={STRENGTHS} value={strength} onChange={setStrength} />
          </OptionGroup>
          <OptionGroup label="Keep exactly" className="min-w-64 flex-1">
            <Input className="h-9" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Brand names, terms… separated by commas" />
          </OptionGroup>
        </>
      }
      input={
        <InputPane value={text} onChange={setText} onRun={submit} running={run.isPending}
          runLabel="Humanize" runIcon={WandSparkles} runVariant="brand" minWords={3}
          placeholder="Paste AI-generated text to rewrite…" />
      }
      result={
        <ResultPanel
          title="Humanized text"
          loading={run.isPending}
          loadingLabel="Rewriting in your chosen tone…"
          empty={!result}
          emptyIcon={WandSparkles}
          emptyTitle="Your rewrite appears here"
          emptyDescription="Choose a tone and strength, then select Humanize."
          badge={<EngineBadge engine={result?.engine} model={result?.model} durationMs={result?.duration_ms} />}
          actions={
            <>
              <Tooltip content={showDiff ? "Hide changes" : "Highlight changes"}>
                <Button variant="ghost" size="icon-sm" onClick={() => setShowDiff((v) => !v)} aria-pressed={showDiff} aria-label="Highlight changes" className={showDiff ? "bg-primary-soft text-primary" : ""}><Highlighter /></Button>
              </Tooltip>
              <CopyButton text={output} />
              <ExportMenu content={output} title="Humanized text" />
            </>
          }
          footer={
            <>
              <TextStatsBar stats={textStats(output)} />
              <div className="flex gap-1.5">
                <Button variant="ghost" size="sm" onClick={() => { setText(output); run.reset(); }}><RotateCcw /> Edit again</Button>
                <Button variant="secondary" size="sm" onClick={() => navigate("/ai-detector", { state: { text: output } })}><ScanSearch /> Check for AI</Button>
              </div>
            </>
          }
        >
          {result && (
            showDiff ? (
              <div className="px-6 py-5"><DiffText before={run.variables?.text} after={output} /></div>
            ) : (
              <TextEditor value={output} onChange={setOutput} ariaLabel="Humanized text" />
            )
          )}
        </ResultPanel>
      }
      below={
        result && (
          <ScoreMeter
            showSplit
            value={result.human_score_after}
            before={result.human_score_before}
            caption={`${formatNumber(result.changes)} words changed. Scores come from the AI Detector's model.`}
          />
        )
      }
    />
  );
}
