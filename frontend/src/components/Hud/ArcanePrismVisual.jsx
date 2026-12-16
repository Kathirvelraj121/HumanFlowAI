import { cn } from "@/utils/cn";

/**
 * High-detail glowing electric-cyan crystalline prism monolith
 * designed to mirror the glowing ice blade artifact in the reference UI.
 */
export function ArcanePrismVisual({ className }) {
  return (
    <div className={cn("relative flex items-center justify-center select-none pointer-events-none", className)}>
      {/* Volumetric cyan ambient bloom */}
      <div
        className="absolute inset-0 rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse 55% 75% at 50% 50%, rgba(56,189,248,0.45) 0%, rgba(14,165,233,0.16) 45%, transparent 74%)",
        }}
      />
      <svg viewBox="0 0 260 340" className="relative h-full w-full drop-shadow-[0_0_26px_rgba(56,189,248,0.55)]">
        <defs>
          <linearGradient id="prismCore" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="32%" stopColor="#38bdf8" />
            <stop offset="68%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>
          <linearGradient id="prismLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#0369a1" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0c1929" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="prismRight" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.9" />
            <stop offset="48%" stopColor="#0ea5e9" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#07111e" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id="goldCollar" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#78350f" />
            <stop offset="35%" stopColor="#fbbf24" />
            <stop offset="65%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <radialGradient id="runeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#38bdf8" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Floating outer crystal shards */}
        <polygon points="48,132 62,108 66,144 52,158" fill="#38bdf8" opacity="0.55" />
        <polygon points="212,175 198,154 194,192 208,205" fill="#7dd3fc" opacity="0.48" />
        <circle cx="72" cy="86" r="2.2" fill="#bae6fd" opacity="0.85" />
        <circle cx="195" cy="112" r="1.8" fill="#fbbf24" opacity="0.85" />
        <circle cx="176" cy="256" r="2.4" fill="#38bdf8" opacity="0.75" />

        {/* Obsidian & Gold Crown Collar */}
        <polygon points="104,78 130,52 156,78 148,96 112,96" fill="#11131a" stroke="url(#goldCollar)" strokeWidth="2.5" />
        <polygon points="94,96 166,96 158,112 102,112" fill="url(#goldCollar)" />

        {/* Main Faceted Arcane Crystal Blade */}
        <polygon points="130,20 162,102 130,318 98,102" fill="url(#prismCore)" />
        <polygon points="130,20 98,102 82,126 130,318" fill="url(#prismLeft)" />
        <polygon points="130,20 162,102 178,126 130,318" fill="url(#prismRight)" />

        {/* Razor specular highlight ridges */}
        <line x1="130" y1="22" x2="130" y2="314" stroke="#e0f2fe" strokeWidth="2.2" opacity="0.85" />
        <line x1="130" y1="102" x2="84" y2="126" stroke="#bae6fd" strokeWidth="1.2" opacity="0.65" />
        <line x1="130" y1="102" x2="176" y2="126" stroke="#bae6fd" strokeWidth="1.2" opacity="0.65" />
        <polygon points="130,108 150,136 130,248 110,136" fill="none" stroke="#e0f2fe" strokeWidth="1" opacity="0.55" />

        {/* Glowing Energy Core Sigil */}
        <circle cx="130" cy="144" r="24" fill="url(#runeGlow)" />
        <polygon points="130,126 140,144 130,162 120,144" fill="#ffffff" opacity="0.92" />

        {/* Decorative Gold Cross-Guard Fins */}
        <polygon points="74,104 104,96 108,114 82,118" fill="url(#goldCollar)" />
        <polygon points="186,104 156,96 152,114 178,118" fill="url(#goldCollar)" />
        <circle cx="130" cy="104" r="5" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
