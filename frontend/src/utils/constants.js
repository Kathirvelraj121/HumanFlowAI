import { BadgeCheck, BookOpen, FileText, Quote, Repeat2, WandSparkles } from "lucide-react";

/** Available tools. `key` matches the backend `tool` value. */
export const TOOLS = [
  {
    key: "humanizer", label: "Humanizer", path: "/humanizer", icon: WandSparkles, tint: "accent",
    blurb: "Rewrite text naturally and keep selected sentences exactly as written.",
  },
  {
    key: "paraphraser", label: "Paraphraser", path: "/paraphraser", icon: Repeat2, tint: "primary",
    blurb: "Rewrite text in a different style while preserving its meaning.",
  },
  {
    key: "summarizer", label: "Summarizer", path: "/summarizer", icon: FileText, tint: "warning",
    blurb: "Create a concise paragraph or bullet-point summary.",
  },
  {
    key: "citation", label: "Citation Generator", path: "/citation", icon: Quote, tint: "success",
    blurb: "Find a source and cite it in APA, MLA, IEEE, Chicago or Harvard.",
  },
  {
    key: "crossref_references", label: "Crossref References", path: "/references", icon: BookOpen, tint: "primary",
    blurb: "Find 10–30 scholarly references for a topic, abstract or research text.",
  },
  {
    key: "doi_checker", label: "DOI Checker", path: "/doi-checker", icon: BadgeCheck, tint: "success",
    blurb: "Check DOI registration and estimate citation style.",
  },
];

export const TOOL_BY_KEY = Object.fromEntries(TOOLS.map((t) => [t.key, t]));

/** Labels retained for documents created by tools that are no longer available. */
export const TOOL_LABELS = {
  humanizer: "Humanizer",
  paraphraser: "Paraphraser",
  grammar: "Grammar Checker",
  summarizer: "Summarizer",
  translator: "Translator",
  citation: "Citation Generator",
  google_reference_search: "Google Scholar References",
  crossref_references: "Crossref References",
};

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

export const CITATION_STYLES = [
  { value: "apa", label: "APA 7" },
  { value: "mla", label: "MLA 9" },
  { value: "ieee", label: "IEEE" },
  { value: "chicago", label: "Chicago" },
  { value: "harvard", label: "Harvard" },
];

export const REFERENCE_COUNTS = [10, 15, 20, 25, 30].map((count) => ({
  value: count,
  label: String(count),
}));

export const SOURCE_TYPES = [
  { value: "journal", label: "Journal article" },
  { value: "book", label: "Book" },
  { value: "website", label: "Website" },
  { value: "conference", label: "Conference paper" },
  { value: "other", label: "Other" },
];

export const EXPORT_FORMATS = [
  { value: "docx", label: "Word document", ext: ".docx" },
  { value: "pdf", label: "PDF", ext: ".pdf" },
  { value: "md", label: "Markdown", ext: ".md" },
  { value: "txt", label: "Plain text", ext: ".txt" },
];
