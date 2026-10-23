const nf = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const formatNumber = (n) => nf.format(Math.round(n ?? 0));
export const formatCompact = (n) => compact.format(n ?? 0);
export const percent = (p, digits = 0) => `${((p ?? 0) * 100).toFixed(digits)}%`;

export function formatMinutes(min) {
  if (!min) return "0 min";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS = [
  ["year", 31536000], ["month", 2592000], ["week", 604800],
  ["day", 86400], ["hour", 3600], ["minute", 60],
];

export function timeAgo(date) {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  for (const [unit, s] of UNITS) {
    if (Math.abs(seconds) >= s) return rtf.format(Math.round(seconds / s), unit);
  }
  return "just now";
}

export function formatDate(date, opts = { month: "short", day: "numeric", year: "numeric" }) {
  return new Date(date).toLocaleDateString("en-US", opts);
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/** Client-side text stats, mirroring the backend's `text_stats`. */
export function textStats(text = "") {
  const words = (text.match(/\b[\w'’-]+\b/gu) || []).length;
  const sentences = text.trim() ? (text.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || []).filter((s) => s.trim()).length : 0;
  return {
    words,
    characters: text.length,
    sentences,
    paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
    reading_time: Math.round((words / 230) * 10) / 10,
  };
}

export const pluralize = (n, word, plural = `${word}s`) => `${formatNumber(n)} ${n === 1 ? word : plural}`;
