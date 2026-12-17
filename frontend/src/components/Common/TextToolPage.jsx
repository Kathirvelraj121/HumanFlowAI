import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Shield, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { PageHeader } from "@/components/Common/PageHeader";
import { EmberButton } from "@/components/Hud/EmberButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { aiService } from "@/services/ai";
import { TOOL_BY_KEY } from "@/utils/constants";
import { cn } from "@/utils/cn";
import { diffWords } from "@/utils/diff";

const HUMANIZER_MODES = ["standard", "academic", "casual", "formal", "creative", "simple"];
const PARAPHRASE_MODES = ["standard", "fluency", "formal", "creative", "shorten", "expand"];
const toolConfig = {
  humanizer: {
    title: "Humanizer",
    description: "Make text clearer and more natural without unnecessary jargon or over-polishing. Select sentences to keep unchanged.",
    run: aiService.humanize,
  },
  paraphraser: {
    title: "Paraphraser",
    description: "Restate your text in a different style while preserving its meaning.",
    run: aiService.paraphrase,
  },
  summarizer: {
    title: "Summarizer",
    description: "Condense long text into a clear paragraph or key points.",
    run: aiService.summarize,
  },
};

function OptionSelect({ label, value, options, onChange }) {
  return (
    <label className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 rounded-md border border-white/15 bg-[#07080c] px-3 py-0 font-mono text-xs font-semibold leading-none capitalize text-zinc-100 outline-none transition-colors hover:border-amber-400/50 focus:border-amber-400"
      >
        {options.map((option) => (
          <option key={option} value={option} className="bg-[#0b0c11] text-zinc-100">
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TextToolPage({ toolKey }) {
  const config = toolConfig[toolKey];
  const tool = TOOL_BY_KEY[toolKey];
  const editorRef = useRef(null);
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [comparisonSource, setComparisonSource] = useState("");
  const [bypassSentences, setBypassSentences] = useState([]);
  const [passThrough, setPassThrough] = useState(false);
  const [editResult, setEditResult] = useState(false);
  const [options, setOptions] = useState({
    mode: "standard",
    strength: 2,
    length: "medium",
    format: "paragraph",
  });
  const modes = toolKey === "humanizer" ? HUMANIZER_MODES : PARAPHRASE_MODES;
  const mutation = useMutation({
    mutationFn: config.run,
    onSuccess: (result, variables) => {
      setOutput(result.output);
      setComparisonSource(variables.text);
      if (toolKey === "humanizer") setEditResult(false);
      if (result.document_id) {
        qc.invalidateQueries({ queryKey: ["history"] });
        qc.invalidateQueries({ queryKey: ["dashboard"] });
      }
      toast.success(`${config.title} complete`);
    },
    onError: (error) => toast.error(error.message),
  });

  const addSelectedSentence = () => {
    const editor = editorRef.current;
    const selected = editor && text.slice(editor.selectionStart, editor.selectionEnd).trim();
    if (!selected) {
      toast.error("Select a complete sentence in the input first.");
      return;
    }
    if (bypassSentences.includes(selected)) return;
    setBypassSentences((current) => [...current, selected]);
    toast.success("Sentence will be kept unchanged");
  };

  const run = () => {
    if (!text.trim()) {
      toast.error("Enter text first.");
      return;
    }
    const request = { text };
    if (toolKey === "humanizer") {
      Object.assign(request, {
        mode: options.mode,
        strength: options.strength,
        bypass_sentences: bypassSentences,
        pass_through: passThrough,
      });
    }
    if (toolKey === "paraphraser") request.mode = options.mode;
    if (toolKey === "summarizer") Object.assign(request, { length: options.length, format: options.format });
    mutation.mutate(request);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader icon={tool.icon} tint={tool.tint} title={config.title} description={config.description} />

      {/* Control Strip */}
      <div className="hud-chamfer-border mb-6">
        <div className="hud-chamfer-inner flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-4">
            {(toolKey === "humanizer" || toolKey === "paraphraser") && (
              <OptionSelect
                label="Mode"
                value={options.mode}
                options={modes}
                onChange={(mode) => setOptions((current) => ({ ...current, mode }))}
              />
            )}
            {toolKey === "humanizer" && (
              <OptionSelect
                label="Strength"
                value={String(options.strength)}
                options={["1", "2", "3"]}
                onChange={(strength) => setOptions((current) => ({ ...current, strength: Number(strength) }))}
              />
            )}
            {toolKey === "humanizer" && (
              <label className="flex cursor-pointer items-center gap-2 font-mono text-[11px] text-zinc-300">
                <input
                  type="checkbox"
                  checked={passThrough}
                  onChange={(event) => setPassThrough(event.target.checked)}
                  className="size-4 accent-amber-400"
                />
                <span>Pass through unchanged</span>
              </label>
            )}
            {toolKey === "summarizer" && (
              <>
                <OptionSelect
                  label="Length"
                  value={options.length}
                  options={["short", "medium", "long"]}
                  onChange={(length) => setOptions((current) => ({ ...current, length }))}
                />
                <OptionSelect
                  label="Format"
                  value={options.format}
                  options={["paragraph", "bullets"]}
                  onChange={(format) => setOptions((current) => ({ ...current, format }))}
                />
              </>
            )}
          </div>

          <EmberButton size="sm" onClick={run} disabled={mutation.isPending || !text.trim()}>
            <Sparkles className="size-3.5" />
            <span>{mutation.isPending ? "Working…" : passThrough && toolKey === "humanizer" ? "Pass through" : config.title}</span>
          </EmberButton>
        </div>
      </div>

      {/* Dual Obsidian Editor Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Input Text</CardTitle>
              <CardDescription>{text.length.toLocaleString()} / 20,000 characters</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setText("");
                setOutput("");
                setComparisonSource("");
                setBypassSentences([]);
              }}
            >
              Clear
            </Button>
          </CardHeader>
          <CardContent>
            <Textarea
              ref={editorRef}
              value={text}
              maxLength={20000}
              onChange={(event) => setText(event.target.value)}
              placeholder="Paste or type your text here…"
              className="min-h-[340px] resize-y"
              aria-label="Input text"
            />
            {toolKey === "humanizer" && (
              <div className="mt-4 rounded-lg border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[11px] text-zinc-400">
                    Select a complete sentence above to lock it untouched.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={addSelectedSentence}
                  >
                    <Shield /> Keep selection
                  </Button>
                </div>
                {bypassSentences.length > 0 && (
                  <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
                    {bypassSentences.map((sentence, index) => (
                      <li key={`${sentence}-${index}`} className="flex items-start gap-2 font-mono text-[11.5px] text-zinc-200">
                        <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                        <span className="min-w-0 flex-1">{sentence}</span>
                        <button
                          aria-label="Remove kept sentence"
                          className="text-zinc-500 hover:text-red-400"
                          onClick={() => setBypassSentences((current) => current.filter((_, i) => i !== index))}
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Output Chamber</CardTitle>
              <CardDescription>
                {toolKey === "humanizer" && output && !editResult
                  ? "Changed words are highlighted in amber."
                  : "Review before copying or exporting."}
              </CardDescription>
            </div>
            {output && (
              <div className="flex items-center gap-1">
                {toolKey === "humanizer" && (
                  <Button variant="ghost" size="sm" onClick={() => setEditResult((editing) => !editing)}>
                    {editResult ? "Highlight diff" : "Edit"}
                  </Button>
                )}
                <CopyButton text={output} />
                <ExportMenu content={output} title={tool.label} />
              </div>
            )}
          </CardHeader>
          <CardContent>
            {toolKey === "humanizer" && output && !editResult ? (
              <div
                className="min-h-[340px] w-full whitespace-pre-wrap break-words rounded-lg border border-white/12 bg-[#07080c]/90 px-4 py-3 text-sm leading-relaxed text-zinc-100 shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)]"
                aria-label="Humanizer result with changed words highlighted"
              >
                {diffWords(comparisonSource, output).map(({ text: token, changed }, index) =>
                  changed ? (
                    <mark key={index} className="rounded bg-amber-500/25 px-0.5 text-amber-100">
                      {token}
                    </mark>
                  ) : (
                    <span key={index}>{token}</span>
                  ),
                )}
              </div>
            ) : (
              <Textarea
                value={output}
                onChange={(event) => setOutput(event.target.value)}
                readOnly={!output}
                placeholder={mutation.isPending ? "Processing through NVIDIA NIM API…" : "Your transformed output will appear here."}
                className={cn("min-h-[340px] resize-y", !output && "text-zinc-500")}
                aria-label="Output text"
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
