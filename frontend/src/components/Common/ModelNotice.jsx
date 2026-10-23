import { Info } from "lucide-react";
import { useModelStatus } from "@/hooks/useHealth";

/**
 * Explains when a tool runs without its AI model. `required` tools (Translator)
 * cannot work at all without it; others fall back to the lite engine.
 *
 * The displayed model name is taken from the live /health response when available
 * (so it always reflects what's actually configured in .env), with `modelName`
 * as a fallback for the initial load or when the server is unreachable.
 */
export function ModelNotice({ modelKey, modelName, required = false }) {
  const status = useModelStatus(modelKey);
  if (!status || status.loaded || (status.mode === "full" && !status.error)) return null;

  // Prefer the real name returned by the backend (e.g. the local path or HF repo id).
  // Strip leading directory separators so a local path reads cleanly.
  const rawName = status.name || modelName;
  const displayName = rawName
    ? rawName.replace(/.*[\\/]/, "")   // keep only the last path segment for local paths
    : modelName;

  const reason = status.error
    ? `${displayName} failed to load.`
    : `${displayName} isn't enabled on this server.`;

  return (
    <div className={`mb-5 flex items-start gap-3 rounded-[14px] border px-4 py-3 text-[13px] ${required ? "border-warning/30 bg-warning-soft" : "border-border bg-surface"}`}>
      <Info className={`mt-0.5 size-4 shrink-0 ${required ? "text-warning" : "text-primary"}`} />
      <p className="text-muted-foreground">
        <span className="font-medium text-foreground">{reason}</span>{" "}
        {required
          ? "Translation needs the model. Start the backend with MODEL_MODE=full to turn it on."
          : "Results come from the built-in lite engine for now. Start the backend with MODEL_MODE=full for model quality."}
      </p>
    </div>
  );
}
