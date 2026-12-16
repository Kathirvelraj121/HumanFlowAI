import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "@/utils/cn";

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;

export function DropdownMenuContent({ className, sideOffset = 6, align = "end", ...props }) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "z-50 min-w-48 rounded-lg border border-white/15 bg-[#0b0c12]/96 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl",
          className,
        )}
        {...props}
      />
    </DropdownPrimitive.Portal>
  );
}

export function DropdownMenuItem({ className, ...props }) {
  return (
    <DropdownPrimitive.Item
      className={cn(
        "flex cursor-pointer select-none items-center gap-2.5 rounded-md px-2.5 py-2 font-mono text-xs text-zinc-200 outline-none data-[highlighted]:bg-amber-500/18 data-[highlighted]:text-amber-200 data-[disabled]:opacity-45 [&_svg]:size-3.5 [&_svg]:text-zinc-400 data-[highlighted]:[&_svg]:text-amber-300",
        className,
      )}
      {...props}
    />
  );
}

export function DropdownMenuLabel({ className, ...props }) {
  return <DropdownPrimitive.Label className={cn("px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500", className)} {...props} />;
}

export function DropdownMenuSeparator({ className, ...props }) {
  return <DropdownPrimitive.Separator className={cn("-mx-1.5 my-1.5 h-px bg-white/10", className)} {...props} />;
}
