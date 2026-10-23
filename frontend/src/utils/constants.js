import {
  FileText, Languages, Quote, Repeat2, ScanSearch, SpellCheck, WandSparkles,
} from "lucide-react";

/** Every writing tool, in sidebar order. `key` matches the backend `tool` value. */
export const TOOLS = [
  {
    key: "humanizer", label: "Humanizer", path: "/humanizer", icon: WandSparkles, tint: "accent",
    blurb: "Rewrite AI-sounding text so it reads like a person wrote it.",
    model: "Llama 3.2 3B Instruct (GGUF)",
  },
  {
    key: "paraphraser", label: "Paraphraser", path: "/paraphraser", icon: Repeat2, tint: "primary",
    blurb: "Say the same thing differently, in six modes.",
    model: "Pegasus paraphrase",
  },
  {
    key: "grammar", label: "Grammar Checker", path: "/grammar", icon: SpellCheck, tint: "success",
    blurb: "Fix grammar, spelling, punctuation and wordiness.",
    model: "T5 + LanguageTool",
  },
  {
    key: "detector", label: "AI Detector", path: "/ai-detector", icon: ScanSearch, tint: "warning",
    blurb: "Estimate how likely a text was written by AI, sentence by sentence.",
    model: "RoBERTa OpenAI detector",
  },
  {
    key: "summarizer", label: "Summarizer", path: "/summarizer", icon: FileText, tint: "primary",
    blurb: "Turn long documents into a paragraph or key points.",
    model: "BART large CNN",
  },
  {
    key: "translator", label: "Translator", path: "/translator", icon: Languages, tint: "accent",
    blurb: "Translate between 200 languages.",
    model: "NLLB-200 600M",
  },
  {
    key: "citation", label: "Citation Generator", path: "/citation", icon: Quote, tint: "success",
    blurb: "Find a source and cite it in APA, MLA, IEEE, Chicago or Harvard.",
    model: "Crossref",
  },
];

export const TOOL_BY_KEY = Object.fromEntries(TOOLS.map((t) => [t.key, t]));

export const NAV_SECTIONS = [
  { label: "Tools", items: TOOLS.map(({ label, path, icon }) => ({ label, path, icon })) },
];

/** Tailwind classes per tint, kept literal so Tailwind can see them. */
export const TINTS = {
  primary: "bg-primary-soft text-primary",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

export const HUMANIZER_MODES = [
  { value: "standard", label: "Standard", hint: "Natural and clear" },
  { value: "academic", label: "Academic", hint: "Objective, no contractions" },
  { value: "casual", label: "Casual", hint: "Relaxed and friendly" },
  { value: "formal", label: "Formal", hint: "Polished business tone" },
  { value: "creative", label: "Creative", hint: "Vivid and varied" },
  { value: "simple", label: "Simple", hint: "Plain words, short sentences" },
];

export const STRENGTHS = [
  { value: 1, label: "Light" },
  { value: 2, label: "Balanced" },
  { value: 3, label: "Strong" },
];

export const PARAPHRASE_MODES = [
  { value: "standard", label: "Standard" },
  { value: "fluency", label: "Fluency" },
  { value: "formal", label: "Formal" },
  { value: "creative", label: "Creative" },
  { value: "shorten", label: "Shorten" },
  { value: "expand", label: "Expand" },
];

export const SUMMARY_LENGTHS = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

export const CITATION_STYLES = [
  { value: "apa", label: "APA 7" },
  { value: "mla", label: "MLA 9" },
  { value: "ieee", label: "IEEE" },
  { value: "chicago", label: "Chicago" },
  { value: "harvard", label: "Harvard" },
];

export const SOURCE_TYPES = [
  { value: "journal", label: "Journal article" },
  { value: "book", label: "Book" },
  { value: "website", label: "Website" },
  { value: "conference", label: "Conference paper" },
  { value: "other", label: "Other" },
];

export const GRAMMAR_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-AU", label: "English (AU)" },
  { value: "en-CA", label: "English (CA)" },
];

export const ISSUE_CATEGORIES = {
  spelling: { label: "Spelling", className: "bg-danger-soft text-danger", underline: "decoration-danger" },
  grammar: { label: "Grammar", className: "bg-primary-soft text-primary", underline: "decoration-primary" },
  punctuation: { label: "Punctuation", className: "bg-warning-soft text-warning", underline: "decoration-warning" },
  style: { label: "Style", className: "bg-accent-soft text-accent", underline: "decoration-accent" },
  clarity: { label: "Clarity", className: "bg-muted text-muted-foreground", underline: "decoration-subtle" },
};

export const EXPORT_FORMATS = [
  { value: "docx", label: "Word document", ext: ".docx" },
  { value: "pdf", label: "PDF", ext: ".pdf" },
  { value: "md", label: "Markdown", ext: ".md" },
  { value: "txt", label: "Plain text", ext: ".txt" },
];

export const SAMPLE_TEXT =
  "In today's fast-paced digital landscape, it is important to note that artificial intelligence plays a crucial role in transforming how organizations operate. Furthermore, businesses leverage robust and comprehensive solutions to facilitate seamless collaboration across teams.\n\nMoreover, this ever-evolving technology is a testament to human ingenuity. In conclusion, companies must embark on this journey to unlock the potential of their data and navigate the complexities of the modern world.";

export const MAX_CHARS = 20000;
