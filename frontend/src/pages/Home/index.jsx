import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  Layers,
  Lock,
  Quote,
  Repeat2,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  Zap,
} from "lucide-react";
import { ArcanePrismVisual } from "@/components/Hud/ArcanePrismVisual";
import { EmberButton } from "@/components/Hud/EmberButton";
import { ScrollProgressRail } from "@/components/Hud/ScrollProgressRail";
import { cn } from "@/utils/cn";

const RAIL_SECTIONS = [
  { id: "hero", label: "Realm" },
  { id: "sanctuary", label: "Studio" },
  { id: "flagship", label: "Flagship" },
  { id: "arsenal", label: "Arsenal" },
];

const FLAGSHIP_SLIDES = [
  {
    key: "humanizer",
    title: "NEURAL HUMANIZER",
    subtitle: "Natural Prose Forged Locally",
    image: "/showcase/artifact-core.jpg",
    path: "/humanizer",
    cta: "OPEN HUMANIZER",
    leftCallout:
      "Lock complete sentences untouched while rewriting surrounding text with authentic human cadence and zero robotic phrasing.",
    rightCallout:
      "Powered by local Ollama Llama 3.2 — combining rewriting, grammar refinement, and live amber word-diff inspection.",
  },
  {
    key: "paraphraser",
    title: "MOLTEN PARAPHRASER",
    subtitle: "Six Precision Tone Modes",
    image: "/showcase/artifact-quill.jpg",
    path: "/paraphraser",
    cta: "OPEN PARAPHRASER",
    leftCallout:
      "Switch seamlessly between Fluency, Formal, Creative, Shorten, and Expand modes while preserving exact original meaning.",
    rightCallout:
      "Zero cloud leaks or API quotas — every draft stays private on your machine with one-click DOCX, PDF, and Markdown export.",
  },
  {
    key: "citations",
    title: "SCHOLARLY CODEX",
    subtitle: "Crossref & DOI Verification",
    image: "/showcase/artifact-vault.jpg",
    path: "/citation",
    cta: "OPEN CITATIONS",
    leftCallout:
      "Search real Crossref metadata, generate APA 7, MLA 9, IEEE, Chicago, or Harvard citations, and assemble sorted bibliographies.",
    rightCallout:
      "Validate batches of DOIs concurrently and pull 10–30 verified scholarly references directly from any research abstract.",
  },
];

const ARSENAL_ITEMS = [
  {
    key: "humanizer",
    name: "HUMANIZER",
    tagline: "Natural tone & sentence locks",
    path: "/humanizer",
    visual: "core",
    icon: WandSparkles,
    stats: [
      { icon: ShieldCheck, label: "Sentence Lock" },
      { icon: Sparkles, label: "6 Modes" },
      { icon: Cpu, label: "Local LLM" },
      { icon: Zap, label: "Word Diff" },
    ],
  },
  {
    key: "paraphraser",
    name: "PARAPHRASER",
    tagline: "Style & fluency restatement",
    path: "/paraphraser",
    visual: "quill",
    icon: Repeat2,
    stats: [
      { icon: Repeat2, label: "6 Tones" },
      { icon: Lock, label: "Private" },
      { icon: Layers, label: "Meaning Safe" },
      { icon: Zap, label: "Instant" },
    ],
  },
  {
    key: "citation",
    name: "CITATION FORGE",
    tagline: "APA, MLA, IEEE & Harvard",
    path: "/citation",
    visual: "vault",
    icon: Quote,
    stats: [
      { icon: Quote, label: "5 Styles" },
      { icon: BookOpen, label: "Crossref" },
      { icon: Layers, label: "Bibliography" },
      { icon: FileText, label: "Export" },
    ],
  },
  {
    key: "summarizer",
    name: "SUMMARIZER",
    tagline: "Paragraphs or crisp bullets",
    path: "/summarizer",
    visual: "prism",
    icon: FileText,
    stats: [
      { icon: FileText, label: "3 Lengths" },
      { icon: Layers, label: "Bullets" },
      { icon: Cpu, label: "Ollama" },
      { icon: Zap, label: "Fast" },
    ],
  },
  {
    key: "references",
    name: "CROSSREF VAULT",
    tagline: "10–30 verified papers instantly",
    path: "/references",
    visual: "vault",
    icon: BookOpen,
    stats: [
      { icon: BookOpen, label: "Up to 30" },
      { icon: ShieldCheck, label: "Real DOIs" },
      { icon: Quote, label: "In-Text" },
      { icon: Layers, label: "4 Languages" },
    ],
  },
  {
    key: "doi",
    name: "DOI SENTINEL",
    tagline: "Batch DOI & style verification",
    path: "/doi-checker",
    visual: "prism",
    icon: BadgeCheck,
    stats: [
      { icon: BadgeCheck, label: "Crossref API" },
      { icon: Zap, label: "4x Parallel" },
      { icon: ShieldCheck, label: "Style Audit" },
      { icon: FileText, label: "Batch List" },
    ],
  },
];

function ArsenalVisual({ type, active }) {
  if (type === "prism") {
    return (
      <ArcanePrismVisual
        className={cn(
          "mx-auto h-40 w-36 transition-transform duration-500 sm:h-48 sm:w-44",
          active ? "scale-105" : "scale-95 opacity-80",
        )}
      />
    );
  }
  const src =
    type === "core"
      ? "/showcase/artifact-core.jpg"
      : type === "quill"
        ? "/showcase/artifact-quill.jpg"
        : "/showcase/artifact-vault.jpg";
  return (
    <img
      src={src}
      alt=""
      className={cn(
        "artifact-blend mx-auto h-40 w-40 object-contain transition-transform duration-500 sm:h-48 sm:w-48",
        active ? "scale-110" : "scale-95 opacity-75",
      )}
    />
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [flagshipIdx, setFlagshipIdx] = useState(0);
  const [arsenalIdx, setArsenalIdx] = useState(0);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });

  const activeFlagship = FLAGSHIP_SLIDES[flagshipIdx];

  const handleHeroMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setMouse({ x: nx, y: ny });
  };

  const handleCardMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setCardTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const prevIdx = (arsenalIdx - 1 + ARSENAL_ITEMS.length) % ARSENAL_ITEMS.length;
  const nextIdx = (arsenalIdx + 1) % ARSENAL_ITEMS.length;
  const visibleArsenal = [
    { item: ARSENAL_ITEMS[prevIdx], idx: prevIdx, pos: "left" },
    { item: ARSENAL_ITEMS[arsenalIdx], idx: arsenalIdx, pos: "center" },
    { item: ARSENAL_ITEMS[nextIdx], idx: nextIdx, pos: "right" },
  ];

  return (
    <div className="relative w-full">
      <ScrollProgressRail sections={RAIL_SECTIONS} />

      {/* =====================================================================
          SECTION 1: HERO STAGE (Matches video 00:00 & 00:19)
          ===================================================================== */}
      <section
        id="hero"
        onMouseMove={handleHeroMove}
        onMouseLeave={() => setMouse({ x: 0, y: 0 })}
        className="relative flex min-h-[calc(100dvh-5.5rem)] flex-col items-center justify-center overflow-hidden px-4 py-16 sm:px-8"
      >
        {/* Subtle radial spotlight behind center title */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[110px]"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(245,158,11,0.12) 0%, rgba(56,189,248,0.06) 45%, transparent 72%)",
          }}
        />

        {/* Floating 3D Artifact 1 — Top Left: Molten Quill (mirrors fiery axe) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 top-4 hidden w-56 md:block lg:left-[4%] lg:top-[6%] lg:w-72 xl:left-[7%] xl:w-80"
          animate={{ x: mouse.x * -18, y: mouse.y * -14 }}
          transition={{ type: "spring", stiffness: 70, damping: 20 }}
        >
          <img
            src="/showcase/artifact-quill.jpg"
            alt=""
            className="artifact-blend animate-float-slow w-full -rotate-12 object-contain"
          />
        </motion.div>

        {/* Floating 3D Artifact 2 — Bottom Left: Neural Sentinel Core (mirrors helmet) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 hidden w-44 md:block lg:bottom-[8%] lg:left-[12%] lg:w-56 xl:left-[15%] xl:w-64"
          animate={{ x: mouse.x * -24, y: mouse.y * -18 }}
          transition={{ type: "spring", stiffness: 65, damping: 20 }}
        >
          <img
            src="/showcase/artifact-core.jpg"
            alt=""
            className="artifact-blend animate-float-reverse w-full object-contain"
          />
        </motion.div>

        {/* Floating 3D Artifact 3 — Top Right: Gilded Knowledge Vault (mirrors golden chest) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 top-6 hidden w-52 md:block lg:right-[6%] lg:top-[5%] lg:w-64 xl:right-[9%] xl:w-72"
          animate={{ x: mouse.x * 20, y: mouse.y * -15 }}
          transition={{ type: "spring", stiffness: 70, damping: 20 }}
        >
          <img
            src="/showcase/artifact-vault.jpg"
            alt=""
            className="artifact-blend animate-float-reverse w-full rotate-6 object-contain"
          />
        </motion.div>

        {/* Floating 3D Artifact 4 — Bottom Right: Electric Cyan Arcane Prism (mirrors glowing crystal sword) */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 right-4 hidden h-64 w-48 md:block lg:bottom-[6%] lg:right-[10%] lg:h-76 lg:w-56 xl:right-[13%]"
          animate={{ x: mouse.x * 22, y: mouse.y * 16 }}
          transition={{ type: "spring", stiffness: 65, damping: 20 }}
        >
          <ArcanePrismVisual className="animate-float-slow h-full w-full rotate-[14deg]" />
        </motion.div>

        {/* Hero Center Copy & CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mx-auto max-w-3xl text-center"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300">
            <span className="size-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#f59e0b]" />
            Local Ollama Writing Engine
          </div>

          <h1 className="hud-title text-3xl font-black leading-[1.12] sm:text-5xl lg:text-[54px]">
            HUMANFLOW AI:
            <br />
            <span className="bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
              THE ART OF NATURAL PROSE
            </span>
          </h1>

          <p className="hud-subtitle mx-auto mt-6 max-w-lg text-xs leading-relaxed sm:text-[13px]">
            Gather your drafts and enter the local writing sanctuary of HumanFlow AI.
            Humanize robotic text, verify DOIs, and forge citations with zero cloud exposure.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <EmberButton to="/humanizer" size="lg">
              <span>DISCOVER</span>
            </EmberButton>
          </div>
        </motion.div>

        {/* Bottom Scroll Indicator */}
        <button
          type="button"
          onClick={() => document.getElementById("sanctuary")?.scrollIntoView({ behavior: "smooth" })}
          className="group absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.26em] text-zinc-400 transition-colors hover:text-amber-300"
        >
          <ChevronDown className="size-4 animate-bounce text-amber-400/80" />
          <span>SCROLL DOWN</span>
        </button>
      </section>

      {/* =====================================================================
          SECTION 2: IMMERSIVE STATEMENT + CRYSTALLINE SANCTUARY CARD (00:01–00:05)
          ===================================================================== */}
      <section
        id="sanctuary"
        className="relative overflow-hidden border-t border-white/10 px-4 py-24 sm:px-8 lg:py-32"
      >
        {/* Cinematic Sanctuary Background — Glowing Golden Portal Archway + Flanking Artifacts */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Warm golden circular sanctuary archway glow behind center card */}
          <div
            className="absolute left-1/2 top-[56%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[14px] border-amber-500/20 blur-[2px] sm:h-[520px] sm:w-[520px]"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(251,191,36,0.38) 0%, rgba(217,119,6,0.22) 34%, rgba(15,17,24,0.85) 68%, transparent 82%)",
              boxShadow: "0 0 110px rgba(245,158,11,0.28), inset 0 0 80px rgba(251,191,36,0.3)",
            }}
          />
          {/* Deep ground horizon reflection (cyan + amber floor light like frames 00:03–00:05) */}
          <div
            className="absolute inset-x-0 bottom-0 h-56"
            style={{
              background:
                "radial-gradient(ellipse 40% 60% at 22% 95%, rgba(245,158,11,0.25), transparent 70%), radial-gradient(ellipse 45% 65% at 78% 95%, rgba(56,189,248,0.26), transparent 70%)",
            }}
          />
          {/* Left sanctuary glowing quill */}
          <img
            src="/showcase/artifact-quill.jpg"
            alt=""
            className="artifact-blend absolute bottom-10 left-[2%] hidden w-60 -rotate-12 opacity-75 lg:block xl:left-[6%] xl:w-72"
          />
          {/* Right sanctuary glowing vault + cyan prism */}
          <img
            src="/showcase/artifact-vault.jpg"
            alt=""
            className="artifact-blend absolute bottom-12 right-[2%] hidden w-60 opacity-85 lg:block xl:right-[6%] xl:w-72"
          />
          <ArcanePrismVisual className="absolute bottom-10 right-[18%] hidden h-56 w-44 opacity-80 xl:block" />
          {/* Top & bottom obsidian fade masks */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#050507] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#050507] to-transparent" />
        </div>

        <div className="relative z-10 mx-auto max-w-5xl">
          {/* Statement Lead-In (matches 00:01–00:02) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.65 }}
            className="mx-auto mb-14 max-w-2xl text-center"
          >
            <p className="hud-title text-xl font-extrabold leading-snug sm:text-3xl">
              IMMERSE YOURSELF IN THE RICHEST LOCAL AI WRITING STUDIO
            </p>
          </motion.div>

          {/* Tilting 3D Crystalline-Bordered Showcase Card (matches 00:03–00:05 NIGHT REALM IS HERE) */}
          <motion.div
            initial={{ opacity: 0, y: 36, rotate: -5, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            onMouseMove={handleCardMove}
            onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
            style={{
              perspective: 1100,
            }}
            className="mx-auto max-w-xl"
          >
            <div
              className="crystal-frame transition-transform duration-200 ease-out"
              style={{
                transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
              }}
            >
              <div className="crystal-frame-inner px-7 py-9 sm:px-11 sm:py-11">
                <h2 className="hud-title text-xl font-black sm:text-2xl">
                  HUMANFLOW REALM IS HERE
                </h2>
                <p className="hud-subtitle mt-4 max-w-md text-xs leading-relaxed sm:text-[13px]">
                  Develop your manuscripts, preserve exact citations, and refine every
                  paragraph in a private, zero-latency local Ollama workspace.
                </p>

                {/* Two Golden Circular Icon Badges (matches RISING STARS & LEVELS) */}
                <div className="mt-7 flex flex-wrap items-center gap-6">
                  <Link
                    to="/humanizer"
                    className="group flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-100 transition-colors hover:text-amber-300"
                  >
                    <span className="grid size-8 place-items-center rounded-full border border-amber-300/80 bg-gradient-to-b from-amber-400 to-amber-600 text-[#050507] shadow-[0_0_16px_rgba(245,158,11,0.55)] transition-transform group-hover:scale-110">
                      <Cpu className="size-4" />
                    </span>
                    <span>LOCAL OLLAMA</span>
                  </Link>

                  <Link
                    to="/references"
                    className="group flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-100 transition-colors hover:text-amber-300"
                  >
                    <span className="grid size-8 place-items-center rounded-full border border-amber-300/80 bg-gradient-to-b from-amber-400 to-amber-600 text-[#050507] shadow-[0_0_16px_rgba(245,158,11,0.55)] transition-transform group-hover:scale-110">
                      <Layers className="size-4" />
                    </span>
                    <span>6 AI ENGINES</span>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: FLAGSHIP ARTIFACT SHOWCASE (00:06–00:10 WINNER'S HELMET)
          ===================================================================== */}
      <section
        id="flagship"
        className="relative overflow-hidden border-t border-white/10 px-4 py-24 sm:px-8 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          {/* Dynamic Flagship Title */}
          <motion.div
            key={activeFlagship.key + "-title"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-center"
          >
            <h2 className="hud-title text-2xl font-black sm:text-4xl">
              {activeFlagship.title}
            </h2>
            <p className="hud-subtitle mt-2 text-xs uppercase tracking-[0.18em] text-amber-400/80">
              {activeFlagship.subtitle}
            </p>
          </motion.div>

          {/* 3-Column HUD Showcase: Left Callout — Center 3D Artifact + 360° Arc — Right Callout */}
          <div className="relative mt-10 grid items-center gap-8 lg:grid-cols-12">
            {/* Left Chamfered HUD Callout */}
            <motion.div
              key={activeFlagship.key + "-left"}
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className="relative lg:col-span-3"
            >
              <div className="hud-chamfer-border">
                <div className="hud-chamfer-inner p-5">
                  <p className="font-mono text-[11.5px] leading-relaxed text-zinc-300">
                    {activeFlagship.leftCallout}
                  </p>
                </div>
              </div>
              {/* Subtle connector line toward center artifact */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 top-1/2 hidden h-px w-10 bg-gradient-to-r from-white/25 to-amber-400/40 lg:block"
              />
            </motion.div>

            {/* Center Glowing 3D Artifact + Curved 360° Arc Selector */}
            <div className="relative flex flex-col items-center lg:col-span-6">
              {/* Molten Fire Underglow */}
              <div
                aria-hidden="true"
                className="animate-pulse-ember pointer-events-none absolute bottom-10 left-1/2 h-36 w-64 -translate-x-1/2 rounded-full blur-3xl"
                style={{
                  background:
                    "radial-gradient(ellipse at center, rgba(251,146,60,0.65) 0%, rgba(245,158,11,0.3) 45%, transparent 75%)",
                }}
              />

              <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeFlagship.key}
                    src={activeFlagship.image}
                    alt={activeFlagship.title}
                    initial={{ opacity: 0, scale: 0.86, rotateY: -25 }}
                    animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                    exit={{ opacity: 0, scale: 0.86, rotateY: 25 }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    className="artifact-blend animate-float-slow h-full w-full object-contain"
                  />
                </AnimatePresence>
              </div>

              {/* Signature Curved Arc Control (mirrors white curved arc + glowing dots under helmet) */}
              <div className="relative -mt-4 flex flex-col items-center">
                <svg viewBox="0 0 260 36" className="h-9 w-64 overflow-visible">
                  <path
                    d="M 12 6 Q 130 34 248 6"
                    fill="none"
                    stroke="rgba(255,255,255,0.3)"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 88 18 Q 130 25 172 18"
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="2"
                  />
                </svg>

                <div className="-mt-4 flex items-center gap-3">
                  {FLAGSHIP_SLIDES.map((slide, idx) => {
                    const active = idx === flagshipIdx;
                    return (
                      <button
                        key={slide.key}
                        type="button"
                        onClick={() => setFlagshipIdx(idx)}
                        aria-label={`Spotlight ${slide.title}`}
                        className={cn(
                          "rounded-full transition-all",
                          active
                            ? "size-3 bg-white shadow-[0_0_12px_#ffffff,0_0_20px_#f59e0b]"
                            : "size-2 bg-white/35 hover:bg-amber-300",
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Chamfered HUD Callout */}
            <motion.div
              key={activeFlagship.key + "-right"}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4 }}
              className="relative lg:col-span-3"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-10 top-1/2 hidden h-px w-10 bg-gradient-to-l from-white/25 to-amber-400/40 lg:block"
              />
              <div className="hud-chamfer-border">
                <div className="hud-chamfer-inner p-5">
                  <p className="font-mono text-[11.5px] leading-relaxed text-zinc-300">
                    {activeFlagship.rightCallout}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Centered LEARN MORE / OPEN TOOL Ember CTA */}
          <div className="mt-10 flex justify-center">
            <EmberButton to={activeFlagship.path} size="default">
              <span>{activeFlagship.cta}</span>
              <ArrowRight className="size-3.5" />
            </EmberButton>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 4: WRITING ARSENAL — 3-CARD CAROUSEL (00:11–00:13 EXTRA EQUIPMENT)
          ===================================================================== */}
      <section
        id="arsenal"
        className="relative overflow-hidden border-t border-white/10 px-4 py-24 sm:px-8 lg:py-28"
      >
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <h2 className="hud-title text-2xl font-black sm:text-4xl">WRITING ARSENAL</h2>
            <p className="hud-subtitle mx-auto mt-3 max-w-md text-xs leading-relaxed">
              Assemble the complete suite of writing &amp; research engines to master every document
            </p>
          </div>

          {/* 3-Card Spotlight Stage */}
          <div className="mt-12 grid items-center gap-5 md:grid-cols-3">
            {visibleArsenal.map(({ item, idx, pos }) => {
              const isCenter = pos === "center";
              return (
                <motion.div
                  key={`${item.key}-${pos}`}
                  layout
                  onClick={() => (isCenter ? navigate(item.path) : setArsenalIdx(idx))}
                  whileHover={{ y: isCenter ? -6 : -2 }}
                  transition={{ duration: 0.25 }}
                  className={cn(
                    "group relative cursor-pointer overflow-hidden rounded-xl border transition-all",
                    isCenter
                      ? "z-10 border-white/25 bg-gradient-to-b from-[#131520] via-[#0c0e15] to-[#08090d] p-7 shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_40px_rgba(245,158,11,0.14)] md:scale-[1.04]"
                      : "border-white/10 bg-[#090a0f]/85 p-5 opacity-60 hover:border-white/20 hover:opacity-90",
                  )}
                >
                  {/* Glowing Top Amber Edge Highlight on Center Card (matches frame 00:12) */}
                  {isCenter && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-10 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent shadow-[0_0_16px_#f59e0b]"
                    />
                  )}

                  {/* 3D Artifact Stage */}
                  <div className="relative flex items-center justify-center py-2">
                    <ArsenalVisual type={item.visual} active={isCenter} />
                  </div>

                  {/* Tool Title & Tagline */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={cn(
                          "font-display uppercase tracking-[0.14em]",
                          isCenter ? "text-sm font-extrabold text-white" : "text-xs font-bold text-zinc-300",
                        )}
                      >
                        {item.name}
                      </h3>
                      {isCenter && (
                        <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400 group-hover:underline">
                          Launch →
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-zinc-400">{item.tagline}</p>
                  </div>

                  {/* 4 Circular Golden Capability Badges (mirrors 4 gold badges under GOLD CHEST) */}
                  <div className="mt-5 flex items-center gap-2.5 border-t border-white/10 pt-4">
                    {item.stats.map((stat) => {
                      const StatIcon = stat.icon;
                      return (
                        <span
                          key={stat.label}
                          title={stat.label}
                          className={cn(
                            "grid size-8 place-items-center rounded-full border transition-all",
                            isCenter
                              ? "border-amber-300/80 bg-gradient-to-b from-amber-400 to-amber-600 text-[#050507] shadow-[0_0_14px_rgba(245,158,11,0.45)]"
                              : "border-white/15 bg-white/[0.06] text-zinc-400",
                          )}
                        >
                          <StatIcon className="size-3.5" />
                        </span>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Circular Prev / Next Carousel Buttons (matches frame 00:12) */}
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setArsenalIdx(prevIdx)}
              aria-label="Previous tool"
              className="grid size-10 place-items-center rounded-full border border-white/25 bg-white/[0.03] text-zinc-200 transition-all hover:border-amber-400 hover:bg-amber-500/15 hover:text-amber-300"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setArsenalIdx(nextIdx)}
              aria-label="Next tool"
              className="grid size-10 place-items-center rounded-full border border-white/25 bg-white/[0.03] text-zinc-200 transition-all hover:border-amber-400 hover:bg-amber-500/15 hover:text-amber-300"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          FOOTER BAR (Matches video 00:17 bottom rail)
          ===================================================================== */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-white/12 px-6 py-5 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500 sm:px-8">
        <p>2026 HUMANFLOW AI &bull; LOCAL OLLAMA &bull; WRITING STUDIO</p>
        <div className="flex items-center gap-3">
          <span className="hidden text-zinc-400 sm:inline">QUICK TOOLS</span>
          <div className="flex items-center gap-1.5">
            {[
              { path: "/humanizer", label: "Humanizer", Icon: WandSparkles },
              { path: "/paraphraser", label: "Paraphraser", Icon: Repeat2 },
              { path: "/citation", label: "Citations", Icon: Quote },
              { path: "/doi-checker", label: "DOI Checker", Icon: BadgeCheck },
            ].map(({ path, label, Icon }) => (
              <Link
                key={path}
                to={path}
                title={label}
                aria-label={label}
                className="grid size-8 place-items-center rounded border border-white/14 bg-white/[0.03] text-zinc-300 transition-colors hover:border-amber-400/60 hover:bg-amber-500/15 hover:text-amber-300"
              >
                <Icon className="size-3.5" />
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
