import { BookOpen, Cloud, Cpu, Globe, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";

/** Identifies current providers and preserves labels for older records. */
export function EngineBadge({ engine, model, durationMs }) {
  if (!engine) return null;
  const isCloud = engine === "cloud";
  const isModel = engine === "model";
  const isNvidia = engine === "nvidia";
  const isCrossref = engine === "crossref";
  const isSemanticScholar = engine === "semantic_scholar";
  const isGoogleScholar = engine === "serpapi";
  const time = durationMs > 0 ? `${durationMs < 1000 ? `${durationMs} ms` : `${(durationMs / 1000).toFixed(1)} s`}` : null;
  const variant = isCloud || isNvidia ? "success" : (isModel ? "accent" : "muted");
  const label = {
    cloud: `Cloud AI (${model || "model"})`,
    model: "AI model",
    nvidia: "NVIDIA NIM",
    gemini: "Gemini",
    openai: "OpenAI",
    openrouter: "OpenRouter",
    serpapi: "Google Scholar",
    crossref: "Crossref",
    semantic_scholar: "Semantic Scholar",
    manual: "Manual citation",
    bypass: "Passed through",
  }[engine] ?? "Previous engine";
  const Icon = (isCloud || isNvidia) ? Cloud : (isModel ? Cpu : ((isGoogleScholar || isSemanticScholar) ? BookOpen : (isCrossref ? Globe : Zap)));

  return (
    <Tooltip content={model}>
      <Badge variant={variant} className="cursor-default">
        <Icon />
        {label}
        {time && <span className="opacity-70">in {time}</span>}
      </Badge>
    </Tooltip>
  );
}
