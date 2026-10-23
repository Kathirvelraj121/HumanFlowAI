import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Languages } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { InputPane } from "@/components/Editor/InputPane";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { TextStatsBar } from "@/components/Statistics/TextStatsBar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip } from "@/components/ui/tooltip";
import { useSettings } from "@/context/SettingsContext";
import { useDraft } from "@/hooks/useDraft";
import { useModelStatus } from "@/hooks/useHealth";
import { queryKeys } from "@/hooks/queryKeys";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { TOOL_BY_KEY } from "@/utils/constants";
import { textStats } from "@/utils/format";

const tool = TOOL_BY_KEY.translator;

function LanguageSelect({ value, onChange, languages, label }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-52" aria-label={label}><SelectValue placeholder={label} /></SelectTrigger>
      <SelectContent>{languages.map((l) => <SelectItem key={l.code} value={l.code}>{l.name}</SelectItem>)}</SelectContent>
    </Select>
  );
}

export default function Translator() {
  const { settings } = useSettings();
  const [text, setText] = useDraft("translator");
  const [source, setSource] = useState("eng_Latn");
  const [target, setTarget] = useState(null);
  const { data: languages = [] } = useQuery({ queryKey: queryKeys.languages, queryFn: aiService.languages, staleTime: Infinity });
  const status = useModelStatus("translator");
  const run = useToolMutation(aiService.translate);
  const r = run.data;
  const activeTarget = target ?? (settings.default_target_language === source ? "spa_Latn" : settings.default_target_language);
  const names = useMemo(() => Object.fromEntries(languages.map((l) => [l.code, l.name])), [languages]);
  const unavailable = status && status.mode !== "full";

  const swap = () => {
    setSource(activeTarget);
    setTarget(source);
    if (r?.translation) setText(r.translation);
  };

  return (
    <ToolLayout
      tool={tool}
      modelKey="translator"
      modelRequired
      options={
        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelect value={source} onChange={setSource} languages={languages} label="From" />
          <Tooltip content="Swap languages">
            <Button variant="secondary" size="icon" onClick={swap} aria-label="Swap languages"><ArrowLeftRight /></Button>
          </Tooltip>
          <LanguageSelect value={activeTarget} onChange={setTarget} languages={languages} label="To" />
          <span className="ml-2 text-xs text-muted-foreground">{languages.length} common languages listed. The model supports 200.</span>
        </div>
      }
      input={
        <InputPane value={text} onChange={setText} running={run.isPending}
          onRun={() => run.mutate({ text, source_lang: source, target_lang: activeTarget })}
          runLabel={unavailable ? "Model not loaded" : "Translate"} runIcon={Languages}
          title={names[source] ?? "Source text"} placeholder="Type or paste text to translate…"
          sample="Good writing is clear thinking made visible. Start with what you want the reader to know, then remove everything that gets in the way." />
      }
      result={
        <ResultPanel
          title={names[r?.target_lang ?? activeTarget] ?? "Translation"}
          loading={run.isPending}
          loadingLabel="Translating paragraph by paragraph…"
          empty={!r}
          emptyIcon={Languages}
          emptyTitle="The translation appears here"
          emptyDescription={unavailable ? "Translation needs the NLLB-200 model. Start the backend with MODEL_MODE=full." : "Pick the languages above, then select Translate."}
          badge={<EngineBadge engine={r?.engine} model={r?.model} durationMs={r?.duration_ms} />}
          actions={<><CopyButton text={r?.translation} /><ExportMenu content={r?.translation} title="Translation" /></>}
          footer={<TextStatsBar stats={textStats(r?.translation ?? "")} />}
        >
          {r && <div className="hw-prose whitespace-pre-wrap px-6 py-5" lang={r.target_lang.slice(0, 2)}>{r.translation}</div>}
        </ResultPanel>
      }
    />
  );
}
