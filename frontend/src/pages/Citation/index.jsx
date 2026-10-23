import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Plus, Quote, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/Common/PageHeader";
import { EmptyState } from "@/components/Common/EmptyState";
import { Field } from "@/components/Common/Field";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { Spinner } from "@/components/Loader/Loader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/context/SettingsContext";
import { citationService } from "@/services/ai";
import { CITATION_STYLES, SOURCE_TYPES, TOOL_BY_KEY } from "@/utils/constants";

const tool = TOOL_BY_KEY.citation;
const BIB_KEY = "hw-bibliography";
const EMPTY = { type: "journal", title: "", authors: [{ given: "", family: "" }], year: "", month: "", day: "", container: "", publisher: "", volume: "", issue: "", pages: "", doi: "", url: "", accessed: "" };
const CONTAINER_LABEL = { journal: "Journal", book: "Series (optional)", website: "Website name", conference: "Conference or proceedings", other: "Published in" };

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function loadBib() {
  try {
    return JSON.parse(localStorage.getItem(BIB_KEY) || "[]");
  } catch {
    return [];
  }
}

const toPayload = (s) => ({
  ...s,
  year: s.year ? Number(s.year) : null,
  month: s.month ? Number(s.month) : null,
  day: s.day ? Number(s.day) : null,
  authors: s.authors.filter((a) => a.family.trim() || a.given.trim()).map((a) => ({ given: a.given.trim(), family: a.family.trim() || a.given.trim() })),
});

const authorLine = (authors) => {
  const names = authors.map((a) => a.family).filter(Boolean);
  return names.length > 3 ? `${names.slice(0, 3).join(", ")} et al.` : names.join(", ");
};

function SearchCard({ onPick }) {
  const [q, setQ] = useState("");
  const search = useMutation({ mutationFn: (query) => citationService.search(query), onError: (e) => toast.error(e.message) });
  return (
    <Card>
      <CardHeader><div><CardTitle>Find a source</CardTitle><CardDescription>Search Crossref by title, author or keywords, or paste a DOI.</CardDescription></div></CardHeader>
      <CardContent>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim().length > 1) search.mutate(q.trim()); }}>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" placeholder="e.g. Attention is all you need, or 10.1038/nature14539" aria-label="Search sources" />
          </div>
          <Button type="submit" disabled={search.isPending || q.trim().length < 2}>{search.isPending ? <Spinner /> : <Search />} Search</Button>
        </form>
        {search.isPending && <div className="mt-4 space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>}
        {search.data && (
          <ul className="scrollbar-thin mt-4 max-h-80 space-y-1.5 overflow-y-auto">
            {search.data.length === 0 && <li className="py-6 text-center text-[13px] text-muted-foreground">No matches. Try fewer words, or enter the details by hand below.</li>}
            {search.data.map((item) => (
              <li key={item.doi || item.title}>
                <button onClick={() => { onPick(item); search.reset(); }} className="w-full rounded-[12px] border border-transparent px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-muted/50">
                  <span className="line-clamp-2 text-[13.5px] font-medium">{item.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <Badge variant="muted">{SOURCE_TYPES.find((t) => t.value === item.type)?.label}</Badge>
                    {authorLine(item.authors) && <span>{authorLine(item.authors)}</span>}
                    {item.container && <span className="italic">{item.container}</span>}
                    {item.year && <span>{item.year}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function SourceForm({ source, setSource }) {
  const set = (k) => (e) => setSource((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const setAuthor = (i, k, v) => setSource((s) => ({ ...s, authors: s.authors.map((a, j) => (j === i ? { ...a, [k]: v } : a)) }));
  const t = source.type;
  return (
    <Card>
      <CardHeader>
        <div><CardTitle>Source details</CardTitle><CardDescription>Filled in from your search. Check and edit anything.</CardDescription></div>
        <Button variant="ghost" size="sm" onClick={() => setSource(EMPTY)}>Clear form</Button>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-6">
        <Field label="Type" className="sm:col-span-2">
          <Select value={t} onValueChange={set("type")}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{SOURCE_TYPES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="Title" htmlFor="c-title" className="sm:col-span-4"><Input id="c-title" value={source.title} onChange={set("title")} placeholder="Title of the work" /></Field>

        <div className="space-y-2 sm:col-span-6">
          <p className="text-[13px] font-medium">Authors</p>
          {source.authors.map((a, i) => (
            <div key={i} className="flex gap-2">
              <Input value={a.given} onChange={(e) => setAuthor(i, "given", e.target.value)} placeholder="First name(s)" aria-label={`Author ${i + 1} first name`} />
              <Input value={a.family} onChange={(e) => setAuthor(i, "family", e.target.value)} placeholder="Last name" aria-label={`Author ${i + 1} last name`} />
              <Button variant="ghost" size="icon" aria-label="Remove author" disabled={source.authors.length === 1}
                onClick={() => setSource((s) => ({ ...s, authors: s.authors.filter((_, j) => j !== i) }))}><X /></Button>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setSource((s) => ({ ...s, authors: [...s.authors, { given: "", family: "" }] }))}><Plus /> Add author</Button>
        </div>

        <Field label="Year" htmlFor="c-year" className="sm:col-span-2"><Input id="c-year" inputMode="numeric" value={source.year} onChange={set("year")} placeholder="2024" /></Field>
        <Field label="Month" htmlFor="c-month" className="sm:col-span-2"><Input id="c-month" inputMode="numeric" value={source.month} onChange={set("month")} placeholder="1–12" /></Field>
        <Field label="Day" htmlFor="c-day" className="sm:col-span-2"><Input id="c-day" inputMode="numeric" value={source.day} onChange={set("day")} placeholder="Optional" /></Field>

        <Field label={CONTAINER_LABEL[t]} htmlFor="c-container" className="sm:col-span-6"><Input id="c-container" value={source.container} onChange={set("container")} /></Field>
        {(t === "journal" || t === "conference") && (
          <>
            <Field label="Volume" htmlFor="c-vol" className="sm:col-span-2"><Input id="c-vol" value={source.volume} onChange={set("volume")} /></Field>
            <Field label="Issue" htmlFor="c-iss" className="sm:col-span-2"><Input id="c-iss" value={source.issue} onChange={set("issue")} /></Field>
            <Field label="Pages" htmlFor="c-pages" className="sm:col-span-2"><Input id="c-pages" value={source.pages} onChange={set("pages")} placeholder="45–67" /></Field>
          </>
        )}
        {t !== "website" && <Field label="Publisher" htmlFor="c-pub" className="sm:col-span-6"><Input id="c-pub" value={source.publisher} onChange={set("publisher")} /></Field>}
        <Field label="DOI" htmlFor="c-doi" className="sm:col-span-3"><Input id="c-doi" value={source.doi} onChange={set("doi")} placeholder="10.xxxx/xxxxx" /></Field>
        <Field label="URL" htmlFor="c-url" className="sm:col-span-3"><Input id="c-url" value={source.url} onChange={set("url")} placeholder="https://" /></Field>
        {t === "website" && <Field label="Date accessed" htmlFor="c-acc" hint="Leave empty to use today's date." className="sm:col-span-3"><Input id="c-acc" value={source.accessed} onChange={set("accessed")} placeholder="12 March 2025" /></Field>}
      </CardContent>
    </Card>
  );
}

export default function Citation() {
  const { settings } = useSettings();
  const qc = useQueryClient();
  const [source, setSource] = useState(EMPTY);
  const [style, setStyle] = useState(null);
  const [bib, setBib] = useState(loadBib);
  const activeStyle = style ?? settings.default_citation_style;
  const payload = useDebounced(useMemo(() => toPayload(source), [source]));

  useEffect(() => {
    try {
      localStorage.setItem(BIB_KEY, JSON.stringify(bib));
    } catch { /* ignore */ }
  }, [bib]);

  const preview = useQuery({
    queryKey: ["citation", "preview", payload, activeStyle],
    queryFn: () => citationService.format({ source: payload, style: activeStyle, save: false }),
    enabled: payload.title.trim().length > 0,
    placeholderData: (prev) => prev,
  });

  const save = useMutation({
    mutationFn: () => citationService.format({ source: toPayload(source), style: activeStyle, save: true }),
    onSuccess: (res) => {
      setBib((b) => [...b.filter((x) => x.citation !== res.citation), { id: res.document_id ?? crypto.randomUUID(), citation: res.citation, html: res.html, style: activeStyle }]);
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["history"] });
      toast.success("Added to bibliography");
    },
    onError: (e) => toast.error(e.message),
  });

  const pick = (item) => setSource({ ...EMPTY, ...item, authors: item.authors.length ? item.authors : EMPTY.authors, year: item.year ?? "", month: item.month ?? "", day: item.day ?? "" });
  const sortedBib = [...bib].sort((a, b) => a.citation.localeCompare(b.citation));
  const bibText = sortedBib.map((b) => b.citation).join("\n\n");
  const p = payload.title.trim() ? preview.data : null;

  return (
    <div>
      <PageHeader icon={tool.icon} tint={tool.tint} title={tool.label} description={tool.blurb} />
      <div className="grid gap-5 xl:grid-cols-5">
        <div className="space-y-5 xl:col-span-3">
          <SearchCard onPick={pick} />
          <SourceForm source={source} setSource={setSource} />
        </div>
        <div className="space-y-5 xl:col-span-2">
          <Card className="xl:sticky xl:top-24">
            <CardHeader className="flex-wrap">
              <CardTitle>Citation</CardTitle>
              <Segmented size="sm" aria-label="Citation style" options={CITATION_STYLES} value={activeStyle} onChange={setStyle} />
            </CardHeader>
            <CardContent>
              {!p ? (
                <EmptyState icon={Quote} title="Your citation appears here" description="Search for a source or type a title to see it formatted." className="py-8" />
              ) : (
                <div className="space-y-4">
                  <div className="relative rounded-[14px] border border-border bg-muted/40 p-4 pr-12">
                    <p className="text-[14.5px] leading-relaxed [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: p.html }} />
                    <div className="absolute right-2 top-2"><CopyButton text={p.citation} /></div>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-[12px] border border-dashed border-border px-4 py-2.5">
                    <span className="text-[13px] text-muted-foreground">In-text: <span className="font-medium text-foreground">{p.in_text}</span></span>
                    <CopyButton text={p.in_text} />
                  </div>
                  <Button className="w-full" onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Spinner /> : <Plus />} Add to bibliography</Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div><CardTitle>Bibliography</CardTitle><CardDescription>{bib.length ? `${bib.length} ${bib.length === 1 ? "source" : "sources"}, sorted A–Z` : "Sources you add are kept here"}</CardDescription></div>
              {bib.length > 0 && (
                <div className="flex gap-0.5">
                  <CopyButton text={bibText} />
                  <ExportMenu content={bibText} title="Bibliography" />
                  <Button variant="ghost" size="icon-sm" onClick={() => setBib([])} aria-label="Clear bibliography"><Trash2 /></Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {!bib.length ? (
                <EmptyState icon={BookOpen} title="No sources yet" description="Format a citation, then add it here to build your reference list." className="py-6" />
              ) : (
                <ol className="space-y-3">
                  {sortedBib.map((b) => (
                    <li key={b.id} className="group flex gap-2 text-[13.5px] leading-relaxed">
                      <p className="flex-1 pl-6 -indent-6 [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: b.html }} />
                      <button onClick={() => setBib((x) => x.filter((y) => y.id !== b.id))} className="h-6 rounded-md p-1 text-subtle opacity-0 transition hover:bg-muted hover:text-foreground focus:opacity-100 group-hover:opacity-100" aria-label="Remove"><X className="size-3.5" /></button>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
