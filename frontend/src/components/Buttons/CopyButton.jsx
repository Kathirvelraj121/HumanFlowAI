import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { useCopy } from "@/hooks/useCopy";

export function CopyButton({ text, label, size = "icon-sm", variant = "ghost", disabled }) {
  const { copied, copy } = useCopy();
  const btn = (
    <Button size={label ? "sm" : size} variant={variant} disabled={disabled || !text} onClick={() => copy(text)} aria-label="Copy">
      {copied ? <Check className="text-success" /> : <Copy />}
      {label && (copied ? "Copied" : label)}
    </Button>
  );
  return label ? btn : <Tooltip content={copied ? "Copied" : "Copy"}>{btn}</Tooltip>;
}
