import { Cloud, Cpu, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";

/** Shows which engine produced a result: the cloud model, local model or lite algorithm. */
export function EngineBadge({ engine, model, durationMs }) {
  if (!engine) return null;
  const isCloud = engine === "cloud";
  const isModel = engine === "model" || engine === "crossref";
  const time = durationMs != null ? `${durationMs < 1000 ? `${durationMs} ms` : `${(durationMs / 1000).toFixed(1)} s`}` : null;
  const variant = isCloud ? "success" : (isModel ? "accent" : "muted");
  const label = isCloud ? `Cloud AI (${model || "fast"})` : (isModel ? "AI model" : "Lite engine");
  const Icon = isCloud ? Cloud : (isModel ? Cpu : Zap);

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
