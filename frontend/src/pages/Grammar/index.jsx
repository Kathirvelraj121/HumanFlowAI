import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCheck, RefreshCw, SpellCheck, X } from "lucide-react";
import { ToolLayout } from "@/components/Common/ToolLayout";
import { OptionGroup } from "@/components/Common/Field";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { InputPane } from "@/components/Editor/InputPane";
import { ResultPanel } from "@/components/ResultPanel/ResultPanel";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDraft } from "@/hooks/useDraft";
import { useToolMutation } from "@/hooks/useToolMutation";
import { aiService } from "@/services/ai";
import { GRAMMAR_LANGUAGES, ISSUE_CATEGORIES, TOOL_BY_KEY } from "@/utils/constants";
import { cn } from "@/utils/cn";

const tool = TOOL_BY_KEY.grammar;

function applyAll(text, issues) {
  return [...issues]
    .filter((i) => i.replacements.length)
    .sort((a, b) => b.offset - a.offset)
    .reduce((t, i) => t.slice(0, i.offset) + i.replacements[0] + t.slice(i.offset + i.length), text);
}

function ScoreRing({ score }) {
  const r = 26, c = 2 * Math.PI * r;
  const color = score >= 90 ? "var(--success)" : score >= 70 ? "var(--warning)" : "var(--danger)";
  return (
    <div className="relative size-16 shrink-0">
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--border)" strokeWidth="6" />
        <motion.circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <span className="tabular absolute inset-0 grid place-items-center text-[17px] font-semibold">{score}</span>
    </div>
  );
}

function IssueCard({ issue, active, onAccept, onIgnore, onFocus }) {
  const cat = ISSUE_CATEGORIES[issue.category];
  return (
    <motion.li layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 16, transition: { duration: 0.15 } }}
      onMouseEnter={onFocus}
      className={cn("rounded-[14px] border bg-surface p-3.5 transition-colors", active ? "border-primary/40 shadow-soft" : "border-border")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={cn("inline-block rounded-full px-2 py-0.5 text-[11px] font-medium", cat.className)}>{cat.label}</span>
          <p className="mt-2 text-[13px] leading-snug text-foreground">{issue.message}</p>
        </div>
        <button onClick={onIgnore} className="rounded-md p-1 text-subtle hover:bg-muted hover:text-foreground" aria-label="Ignore"><X className="size-3.5" /></button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px]">
        <span className="rounded-md bg-danger-soft px-1.5 py-0.5 text-danger line-through decoration-danger/50">{issue.original.length > 60 ? issue.original.slice(0, 60) + "…" : issue.original}</span>
        {issue.replacements.slice(0, 3).map((r) => (
          <button key={r} onClick={() => onAccept(r)} className="inline-flex items-center gap-1 rounded-md bg-success-soft px-1.5 py-0.5 font-medium text-success transition hover:ring-2 hover:ring-success/25">
            <Check className="size-3" />{r.trim() || "Remove"}
          </button>
        ))}
      </div>
    </motion.li>
  );
}

function Annotated({ text, issues, activeIdx, onPick }) {
  const parts = [];
  let cursor = 0;
  issues.forEach((issue, idx) => {
    if (issue.offset < cursor) return;
    parts.push(<span key={`t${idx}`}>{text.slice(cursor, issue.offset)}</span>);
    parts.push(
      <button key={`i${idx}`} onClick={() => onPick(idx)}
        className={cn("rounded-[3px] underline decoration-2 underline-offset-4", ISSUE_CATEGORIES[issue.category].underline, activeIdx === idx && "bg-primary-soft")}>
        {text.slice(issue.offset, issue.offset + Math.max(issue.length, 1))}
      </button>,
    );
    cursor = issue.offset + Math.max(issue.length, 1);
  });
  parts.push(<span key="end">{text.slice(cursor)}</span>);
  return <div className="hw-prose whitespace-pre-wrap">{parts}</div>;
}

export default function Grammar() {
  const [text, setText] = useDraft("grammar");
  const [language, setLanguage] = useState("en-US");
  const [issues, setIssues] = useState([]);
  const [checked, setChecked] = useState(null);
  const [activeIdx, setActiveIdx] = useState(null);
  const [tab, setTab] = useState("suggestions");
  const run = useToolMutation(aiService.grammar, {
    onSuccess: (d, vars) => { setIssues(d.issues); setChecked(vars.text); setActiveIdx(null); },
  });
  const result = run.data;
  const stale = checked !== null && text !== checked;
  const counts = useMemo(() => issues.reduce((acc, i) => ({ ...acc, [i.category]: (acc[i.category] || 0) + 1 }), {}), [issues]);
  const corrected = useMemo(() => (checked != null ? applyAll(checked, issues) : ""), [checked, issues]);

  const accept = (idx, replacement) => {
    const issue = issues[idx];
    const next = text.slice(0, issue.offset) + replacement + text.slice(issue.offset + issue.length);
    const delta = replacement.length - issue.length;
    setIssues(issues.filter((_, i) => i !== idx).map((i) => (i.offset > issue.offset ? { ...i, offset: i.offset + delta } : i)));
    setText(next);
    setChecked(next);
    setActiveIdx(null);
  };
  const ignore = (idx) => setIssues(issues.filter((_, i) => i !== idx));
  const acceptAll = () => { setText(corrected); setChecked(corrected); setIssues([]); };

  return (
    <ToolLayout
      tool={tool}
      modelKey="grammar"
      options={
        <OptionGroup label="Language">
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
            <SelectContent>{GRAMMAR_LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}</SelectContent>
          </Select>
        </OptionGroup>
      }
      input={
        <InputPane value={text} onChange={setText} onRun={() => run.mutate({ text, language })} running={run.isPending}
          runLabel="Check text" runIcon={SpellCheck}
          sample={"i recieve alot of emails becuase our newsletter go out every week. She could of replied sooner , but the the team was busy.\n\nIn order to fix this we needs a better process"}
          placeholder="Paste text to check for grammar, spelling and style…" />
      }
      result={
        <ResultPanel
          title="Suggestions"
          loading={run.isPending}
          loadingLabel="Checking grammar, spelling and style…"
          empty={!result}
          emptyIcon={SpellCheck}
          emptyTitle="Suggestions appear here"
          emptyDescription="Each one explains the problem. Accept it with one click."
          badge={<EngineBadge engine={result?.engine} model={result?.model} durationMs={result?.duration_ms} />}
          actions={<CopyButton text={corrected} />}
        >
          {result && (
            <div className="px-5 py-4">
              <div className="flex items-center gap-4 rounded-[14px] border border-border bg-muted/40 p-4">
                <ScoreRing score={issues.length ? result.score : Math.max(result.score, 100)} />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold">
                    {issues.length ? `${issues.length} ${issues.length === 1 ? "suggestion" : "suggestions"}` : "Looks good"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {Object.entries(counts).map(([cat, n]) => (
                      <span key={cat} className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", ISSUE_CATEGORIES[cat].className)}>{n} {ISSUE_CATEGORIES[cat].label.toLowerCase()}</span>
                    ))}
                    {!issues.length && <span className="text-[13px] text-muted-foreground">No remaining issues in this text.</span>}
                  </div>
                </div>
                {issues.some((i) => i.replacements.length) && !stale && (
                  <Button size="sm" onClick={acceptAll}><CheckCheck /> Accept all</Button>
                )}
              </div>

              {stale ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-[14px] border border-warning/30 bg-warning-soft px-4 py-3 text-[13px]">
                  <span>You edited the text, so these suggestions may be out of date.</span>
                  <Button size="sm" variant="secondary" onClick={() => run.mutate({ text, language })}><RefreshCw /> Check again</Button>
                </div>
              ) : (
                <Tabs value={tab} onValueChange={setTab} className="mt-4">
                  <TabsList>
                    <TabsTrigger value="suggestions">Suggestions <Badge variant="muted" className="ml-0.5 px-1.5">{issues.length}</Badge></TabsTrigger>
                    <TabsTrigger value="annotated">In context</TabsTrigger>
                    <TabsTrigger value="corrected">Corrected text</TabsTrigger>
                  </TabsList>
                  <TabsContent value="suggestions" className="mt-3">
                    <ul className="space-y-2.5">
                      <AnimatePresence initial={false}>
                        {issues.map((issue, idx) => (
                          <IssueCard key={`${issue.offset}-${issue.original}-${issue.message}`} issue={issue} active={activeIdx === idx}
                            onFocus={() => setActiveIdx(idx)} onAccept={(r) => accept(idx, r)} onIgnore={() => ignore(idx)} />
                        ))}
                      </AnimatePresence>
                    </ul>
                  </TabsContent>
                  <TabsContent value="annotated" className="mt-4 px-1">
                    <Annotated text={checked} issues={issues} activeIdx={activeIdx} onPick={(i) => { setActiveIdx(i); setTab("suggestions"); }} />
                  </TabsContent>
                  <TabsContent value="corrected" className="mt-4 px-1">
                    <div className="hw-prose whitespace-pre-wrap">{corrected}</div>
                  </TabsContent>
                </Tabs>
              )}
            </div>
          )}
        </ResultPanel>
      }
    />
  );
}
