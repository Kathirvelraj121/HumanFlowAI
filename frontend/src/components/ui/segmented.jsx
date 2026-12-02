import { useId } from "react";
import { cn } from "@/utils/cn";

/** Paper UI mode-button grid */
export function Segmented({ options, value, onChange, size = "default", className, "aria-label": ariaLabel }) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("flex flex-wrap gap-1", className)}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={opt.hint}
            onClick={() => onChange(opt.value)}
            className={cn("mode-btn", active && "active", size === "sm" && "text-[9px] px-2 py-0.5")}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
