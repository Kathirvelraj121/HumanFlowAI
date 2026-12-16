import { useEffect, useRef } from "react";
import { cn } from "@/utils/cn";

/**
 * Ambient obsidian smoke + gently rising warm amber & cyan ember sparks.
 * Renders lightly on a single canvas with automatic reduced-motion fallback.
 */
export function EmberAtmosphere({ className, density = 34 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width || window.innerWidth;
      height = rect.height || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const sparks = Array.from({ length: density }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.9,
      vy: -(0.14 + Math.random() * 0.42),
      vx: (Math.random() - 0.5) * 0.22,
      alpha: 0.18 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      cyan: idx % 6 === 0,
    }));

    const tick = (t) => {
      ctx.clearRect(0, 0, width, height);
      for (const s of sparks) {
        s.y += s.vy;
        s.x += s.vx + Math.sin(t * 0.0007 + s.phase) * 0.16;
        if (s.y < -12) {
          s.y = height + 12;
          s.x = Math.random() * width;
        }
        if (s.x < -12) s.x = width + 12;
        if (s.x > width + 12) s.x = -12;

        const flicker = 0.65 + 0.35 * Math.sin(t * 0.003 + s.phase);
        const a = s.alpha * flicker;
        const grad = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.8);
        if (s.cyan) {
          grad.addColorStop(0, `rgba(186, 230, 253, ${a})`);
          grad.addColorStop(0.45, `rgba(56, 189, 248, ${a * 0.55})`);
          grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        } else {
          grad.addColorStop(0, `rgba(255, 243, 199, ${a})`);
          grad.addColorStop(0.42, `rgba(245, 158, 11, ${a * 0.65})`);
          grad.addColorStop(1, "rgba(234, 88, 12, 0)");
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [density]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none fixed inset-0 z-0 overflow-hidden", className)}>
      {/* Deep void base */}
      <div className="absolute inset-0 bg-[#050507]" />
      {/* Drifting atmospheric smoke plumes */}
      <div
        className="animate-smoke-a absolute -left-[15%] -top-[10%] h-[70vh] w-[75vw] rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,255,255,0.065) 0%, rgba(245,158,11,0.05) 38%, transparent 72%)",
        }}
      />
      <div
        className="animate-smoke-b absolute -bottom-[15%] -right-[10%] h-[65vh] w-[70vw] rounded-full blur-[130px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(56,189,248,0.06) 0%, rgba(255,255,255,0.04) 40%, transparent 72%)",
        }}
      />
      <div
        className="absolute left-1/2 top-[35%] h-[50vh] w-[55vw] -translate-x-1/2 rounded-full blur-[140px]"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(245,158,11,0.045) 0%, transparent 70%)",
        }}
      />
      {/* Rising ember particle canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
