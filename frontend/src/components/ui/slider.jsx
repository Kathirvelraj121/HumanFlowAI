import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/utils/cn";

export function Slider({ className, ...props }) {
  return (
    <SliderPrimitive.Root className={cn("relative flex w-full touch-none select-none items-center", className)} {...props}>
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-sm border-2 border-[var(--ink)] bg-[var(--muted)]">
        <SliderPrimitive.Range className="absolute h-full bg-[var(--gold)]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block size-3.5 rounded-sm border-2 border-[var(--ink)] bg-[var(--surface)] shadow-[var(--shadow-ink-sm)] transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]" />
    </SliderPrimitive.Root>
  );
}
