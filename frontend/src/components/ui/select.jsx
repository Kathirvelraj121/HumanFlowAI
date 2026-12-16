import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/utils/cn";

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;
export const SelectGroup = SelectPrimitive.Group;

export function SelectTrigger({ className, children, ...props }) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-white/14 bg-[#07080c] px-3.5 font-mono text-xs text-zinc-100 shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)] outline-none transition-colors hover:border-white/25 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-500/20 data-[placeholder]:text-zinc-500 [&>span]:truncate",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="size-3.5 shrink-0 text-amber-400/80" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}

export function SelectContent({ className, children, position = "popper", ...props }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        sideOffset={6}
        className={cn(
          "relative z-50 max-h-80 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-white/16 bg-[#0b0c12]/98 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl",
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport className="scrollbar-thin p-1.5">{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

export function SelectItem({ className, children, description, ...props }) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center rounded-md py-2 pl-3 pr-8 font-mono text-xs text-zinc-200 outline-none data-[highlighted]:bg-amber-500/18 data-[highlighted]:text-amber-200 data-[disabled]:opacity-45",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      {description && <span className="ml-2 text-[11px] text-zinc-500">{description}</span>}
      <SelectPrimitive.ItemIndicator className="absolute right-2.5 text-amber-400">
        <Check className="size-3.5" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export function SelectLabel({ className, ...props }) {
  return <SelectPrimitive.Label className={cn("px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500", className)} {...props} />;
}
