/**
 * Word-level diff (LCS) used to highlight which words a rewrite changed.
 * Returns the tokens of `after`, each marked `changed` or not. Whitespace is kept
 * as its own token so the text renders exactly. Bails out (no highlights) on
 * very large inputs to keep the UI responsive.
 */
const tokenize = (s) => s.match(/\s+|[^\s]+/g) || [];
const norm = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

/** Word-level LCS; result tokens indicate which words changed. */
export function diffWords(before = "", after = "", maxCells = 3_000_000) {
  const a = tokenize(before).filter((t) => t.trim());
  const bAll = tokenize(after);
  const b = bAll.map((t, i) => ({ t, i })).filter(({ t }) => t.trim());
  if (!a.length || a.length * b.length > maxCells) return bAll.map((t) => ({ text: t, changed: false }));

  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = norm(a[i]) === norm(b[j].t) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const same = new Set();
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (norm(a[i]) === norm(b[j].t)) { same.add(b[j].i); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return bAll.map((t, idx) => ({ text: t, changed: !!t.trim() && !same.has(idx) }));
}

export function changeRatio(tokens) {
  const words = tokens.filter((t) => t.text.trim());
  return words.length ? words.filter((t) => t.changed).length / words.length : 0;
}
