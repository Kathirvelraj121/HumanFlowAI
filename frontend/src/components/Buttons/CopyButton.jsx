import { Check, Copy } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { useCopy } from "@/hooks/useCopy";
import { cn } from "@/utils/cn";

export function CopyButton({ text, label, disabled }) {
  const { copied, copy } = useCopy();
  const btn = (
    <button
      disabled={disabled || !text}
      onClick={() => copy(text)}
      aria-label="Copy"
      className={cn(
        "ink-btn flex items-center gap-1 bg-[var(--muted)] px-2.5 py-1 text-[9px] font-black uppercase text-[var(--muted-foreground)] hover:bg-[var(--surface)] disabled:opacity-40",
        copied && "border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]",
      )}
    >
      {copied ? <Check className="size-3 text-[var(--success)]" /> : <Copy className="size-3" />}
      {copied ? "Copied!" : (label || "Copy")}
    </button>
  );
  return <Tooltip content={copied ? "Copied!" : "Copy"}>{btn}</Tooltip>;
}
