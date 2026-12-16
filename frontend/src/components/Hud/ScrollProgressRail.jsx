import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

/**
 * Signature left-edge vertical HUD scroll rail with glowing amber orb indicator.
 */
export function ScrollProgressRail({ sections = [], className }) {
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / max));
      setProgress(pct);

      if (sections.length) {
        let best = 0;
        const mid = window.innerHeight * 0.42;
        sections.forEach((sec, idx) => {
          const el = document.getElementById(sec.id);
          if (!el) return;
          const top = el.getBoundingClientRect().top;
          if (top <= mid) best = idx;
        });
        setActiveIndex(best);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  return (
    <aside
      aria-label="Section progress"
      className={cn(
        "pointer-events-auto fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center xl:flex",
        className,
      )}
    >
      <div className="relative h-44 w-px bg-gradient-to-b from-transparent via-white/30 to-transparent">
        {/* Glowing amber orb tracking scroll progress */}
        <span
          className="absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 shadow-[0_0_12px_#f59e0b,0_0_24px_rgba(245,158,11,0.85)] transition-[top] duration-150 ease-out"
          style={{ top: `${10 + progress * 80}%` }}
        />
      </div>
      {sections.length > 0 && (
        <div className="mt-4 flex flex-col items-center gap-2">
          {sections.map((sec, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={sec.id}
                type="button"
                title={sec.label}
                onClick={() => document.getElementById(sec.id)?.scrollIntoView({ behavior: "smooth" })}
                className={cn(
                  "group relative grid size-4 place-items-center transition-all",
                )}
                aria-label={`Scroll to ${sec.label}`}
              >
                <span
                  className={cn(
                    "block rounded-full transition-all",
                    active
                      ? "size-1.5 bg-amber-400 shadow-[0_0_8px_#f59e0b]"
                      : "size-1 bg-white/25 group-hover:bg-white/60",
                  )}
                />
              </button>
            );
          })}
        </div>
      )}
    </aside>
  );
}
