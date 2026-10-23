import { useNavigate } from "react-router";
import { ScanSearch, WandSparkles } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { InputPane } from "@/components/Editor/InputPane";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { ScoreMeter } from "@/components/Statistics/ScoreMeter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { useDraft } from "@/hooks/useDraft";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { TOOL_BY_KEY } from "@/utils/constants";
import { formatNumber, percent } from "@/utils/format";

const tool = TOOL_BY_KEY.detector;

const VERDICTS = {
  likely_ai: { label: "Likely AI-generated", variant: "accent", text: "Most of this text has patterns typical of language models." },
  mixed: { label: "Mixed signals", variant: "warning", text: "Some passages read as AI-written and others as human." },
  likely_human: { label: "Likely human-written", variant: "success", text: "This text has the variety and rhythm typical of human writing." },
};

export default function AIDetector() {
  const navigate = useNavigate();
  const [text, setText] = useDraft("detector");
  const run = useToolMutation(aiService.detect);
  const r = run.data;
  const verdict = r && VERDICTS[r.verdict];
  const flagged = r?.sentences.filter((s) => s.ai_probability >= 0.65).length ?? 0;

  return (
    <ToolLayout
      tool={tool}
      modelKey="detector"
      input={
        <InputPane value={text} onChange={setText} onRun={() => run.mutate({ text })} running={run.isPending}
          runLabel="Scan text" runIcon={ScanSearch} minWords={5} placeholder="Paste at least a paragraph for a reliable result…" />
      }
      result={
        <ResultPanel
          title="Analysis"
          loading={run.isPending}
          loadingLabel="Scoring each sentence…"
          empty={!r}
          emptyIcon={ScanSearch}
          emptyTitle="The analysis appears here"
          emptyDescription="You'll get an overall score and a sentence-by-sentence breakdown. Longer texts give more reliable results."
          badge={<EngineBadge engine={r?.engine} model={r?.model} durationMs={r?.duration_ms} />}
          footer={
            <>
              <p className="tabular text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{flagged}</span> of {r?.sentences.length} sentences read as AI
              </p>
              <Button variant="brand" size="sm" onClick={() => navigate("/humanizer", { state: { text: run.variables?.text } })}><WandSparkles /> Humanize this text</Button>
            </>
          }
        >
          {r && (
            <div className="space-y-5 px-5 py-4">
              <ScoreMeter value={r.human_probability} label="Human score" />
              <div className="flex flex-wrap items-start gap-3">
                <Badge variant={verdict.variant} className="px-3 py-1 text-[13px]">{verdict.label}</Badge>
                <Badge variant="outline" className="py-1">Confidence: {r.confidence}</Badge>
                <p className="basis-full text-[13px] text-muted-foreground">
                  {verdict.text} AI probability is {percent(r.ai_probability)} across {formatNumber(r.stats.words)} words.
                  {r.confidence === "low" && " Treat this as a rough signal: the text is short or the score is close to 50%."}
                </p>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[13px] font-semibold">Sentence by sentence</h3>
                  <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    Human <span className="h-2 w-16 rounded-full bg-gradient-to-r from-accent/0 to-accent/40" /> AI
                  </span>
                </div>
                <p className="hw-prose rounded-[14px] border border-border p-4">
                  {r.sentences.map((s, i) => (
                    <Tooltip key={i} content={`${percent(s.ai_probability)} AI`}>
                      <span className="cursor-default rounded-[4px] px-0.5 [box-decoration-break:clone]"
                        style={{ background: `color-mix(in srgb, var(--accent) ${Math.round(Math.max(0, s.ai_probability - 0.35) * 70)}%, transparent)` }}>
                        {s.text}
                      </span>
                    </Tooltip>
                  )).reduce((acc, el, i) => (i ? [...acc, " ", el] : [el]), [])}
                </p>
              </div>
              <p className="text-xs text-subtle">AI detection is probabilistic. Don't use it as the only evidence about who wrote a text.</p>
            </div>
          )}
        </ResultPanel>
      }
    />
  );
}
