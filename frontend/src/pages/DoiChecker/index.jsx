import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, ExternalLink, Search } from "lucide-react";
import { PageHeader } from "@/components/Common/PageHeader";
import { Spinner } from "@/components/Loader/Loader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/input";
import { citationService } from "@/services/ai";
import { CITATION_STYLES, TOOL_BY_KEY } from "@/utils/constants";

const tool = TOOL_BY_KEY.doi_checker;
const DOI_PATTERN = /10\.\d{4,9}\/[^\s"'<>]+/i;
const STYLE_LABELS = {
  apa: "APA 7",
  mla: "MLA 9",
  ieee: "IEEE",
  chicago: "Chicago",
  harvard: "Harvard",
};
const CHECK_CONCURRENCY = 4;

function extractDoi(reference) {
  const match = reference.match(DOI_PATTERN);
  if (!match) {
    return /(?:doi\.org\/|^\s*doi\s*:|^\s*10\.)/i.test(reference)
      ? { status: "invalid" }
      : { status: "missing" };
  }

  const doi = match[0].replace(/[.,;:!?)}\]]+$/, "");
  if (!/^10\.\d{4,9}\/\S+$/i.test(doi)) return { status: "invalid" };
  return { status: "ready", doi };
}

function detectCitationStyle(reference) {
  const text = reference.replace(/\s+/g, " ").trim();

  if (
    /^\s*\[\d+\]\s+(?:[A-Z]\.\s*)+[A-Z][A-Za-z'-]+,\s*[“"]/i.test(text) ||
    /^\s*\d+[.)]\s+(?:[A-Z]\.\s*)+[A-Z][A-Za-z'-]+,\s*[“"]/i.test(text) ||
    /^(?:[A-Z]\.\s*)+[A-Z][A-Za-z'-]+,\s*[“"].*\b(?:vol\.|no\.|pp\.|doi:)/i.test(text)
  ) return "ieee";
  if (/\((?:19|20)\d{2}[a-z]?\)\.\s/.test(text)) return "apa";
  if (/\((?:19|20)\d{2}[a-z]?\)\s+['‘][^'’]+['’]/.test(text)) return "harvard";
  if (/\b(?:19|20)\d{2}\.\s*[“"][^”"]+[”"]/.test(text)) return "chicago";
  if (/[“"][^”"]+[”"].*\bvol\.\s*[^,]+,\s*no\.\s*[^,]+,\s*(?:18|19|20)\d{2}\b/i.test(text)) return "mla";
  return null;
}

function getStyleResult(reference, targetStyle) {
  const detectedStyle = detectCitationStyle(reference);
  if (!detectedStyle) {
    return {
      status: "uncertain",
      message: `Unable to verify whether this follows ${STYLE_LABELS[targetStyle]}.`,
    };
  }
  if (detectedStyle === targetStyle) {
    return {
      status: "match",
      message: `Its visible style markers match ${STYLE_LABELS[targetStyle]}.`,
    };
  }
  return {
    status: "mismatch",
    message: `Its visible style markers look like ${STYLE_LABELS[detectedStyle]}, not ${STYLE_LABELS[targetStyle]}.`,
  };
}

async function checkReference(reference) {
  const extracted = extractDoi(reference);
  if (extracted.status !== "ready") {
    return { reference, status: extracted.status };
  }

  try {
    const record = await citationService.lookupDoi(extracted.doi);
    return { reference, doi: extracted.doi, record, status: "registered" };
  } catch (error) {
    if (error.status === 404) {
      return { reference, doi: extracted.doi, status: "not_found" };
    }
    return { reference, doi: extracted.doi, message: error.message, status: "error" };
  }
}

const RESULT_LABELS = {
  registered: "DOI is registered with Crossref",
  not_found: "No Crossref record found",
  invalid: "Invalid DOI format",
  missing: "No DOI found — not checked",
};

function ReferenceResult({ result, index, targetStyle }) {
  const registered = result.status === "registered";
  const hasProblem = !registered;
  const styleResult = getStyleResult(result.reference, targetStyle);

  return (
    <li className="rounded-lg border border-white/12 bg-[#07080c]/85 p-4 transition-colors hover:border-white/20">
      <div className="flex items-start gap-2.5">
        {registered
          ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
          : <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-400" />}
        <div className="min-w-0 flex-1">
          <p className={`font-mono text-xs font-semibold uppercase tracking-wider ${registered ? "text-emerald-300" : "text-zinc-100"}`}>
            Reference {index + 1}: {RESULT_LABELS[result.status]}
          </p>
          <p className="mt-1.5 break-words text-sm text-zinc-300">{result.reference}</p>
          <p className={`mt-2 font-mono text-[11.5px] font-medium ${
            styleResult.status === "match" ? "text-emerald-400"
              : styleResult.status === "mismatch" ? "text-red-400"
                : "text-zinc-400"
          }`} role={styleResult.status === "mismatch" ? "alert" : undefined}>
            Format check: {styleResult.message}
          </p>
          {result.doi && <p className="mt-2 break-all font-mono text-xs text-amber-300">DOI: {result.doi}</p>}
          {result.record && (
            <p className="mt-1.5 font-mono text-xs text-zinc-400">
              Crossref title: {result.record.title}
              {result.record.year ? ` (${result.record.year})` : ""}
            </p>
          )}
          {result.status === "not_found" && (
            <p className="mt-1 font-mono text-xs text-zinc-400">
              Check the spelling. The DOI may be unregistered or not indexed by Crossref.
            </p>
          )}
          {result.status === "error" && (
            <p className="mt-1 font-mono text-xs text-red-400">Could not verify: {result.message}</p>
          )}
          {registered && (
            <a
              className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-medium text-sky-400 hover:text-sky-300 hover:underline"
              href={`https://doi.org/${encodeURIComponent(result.record.doi).replace(/%2F/gi, "/")}`}
              target="_blank"
              rel="noreferrer"
            >
              Open DOI <ExternalLink className="size-3" />
            </a>
          )}
          {hasProblem && result.status === "missing" && (
            <p className="mt-1 font-mono text-xs text-zinc-400">Add a DOI to this reference to verify it.</p>
          )}
        </div>
      </div>
    </li>
  );
}

export default function DoiChecker() {
  const [references, setReferences] = useState("");
  const [inputError, setInputError] = useState("");
  const [targetStyle, setTargetStyle] = useState("apa");
  const [results, setResults] = useState([]);
  const [progress, setProgress] = useState(null);
  const check = useMutation({
    mutationFn: async (items) => {
      let nextIndex = 0;
      let completed = 0;
      const worker = async () => {
        while (nextIndex < items.length) {
          const index = nextIndex++;
          const result = await checkReference(items[index]);
          setResults((current) => [...current, { ...result, index }]);
          completed += 1;
          setProgress({ completed, total: items.length });
        }
      };
      setProgress({ completed: 0, total: items.length });
      await Promise.all(Array.from(
        { length: Math.min(CHECK_CONCURRENCY, items.length) },
        () => worker(),
      ));
    },
    onSettled: () => setProgress(null),
  });
  const entries = references.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  const submit = (event) => {
    event.preventDefault();
    if (!entries.length) {
      check.reset();
      setResults([]);
      setInputError("Paste at least one reference or DOI.");
      return;
    }
    setInputError("");
    setResults([]);
    check.mutate(entries);
  };

  return (
    <div>
      <PageHeader icon={tool.icon} tint={tool.tint} title={tool.label} description={tool.blurb} />
      <div className="mx-auto max-w-3xl space-y-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Check references</CardTitle>
              <CardDescription>Paste any number of full references or DOI links/identifiers, one per line. We estimate the citation style and queue DOI checks to avoid sending too many requests at once.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-w-xs space-y-2">
              <label className="text-sm font-medium" htmlFor="target-citation-style">Expected citation format</label>
              <Select value={targetStyle} onValueChange={setTargetStyle}>
                <SelectTrigger id="target-citation-style"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CITATION_STYLES.map((style) => (
                    <SelectItem key={style.value} value={style.value}>{style.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <form className="space-y-3" onSubmit={submit}>
              <Textarea
                value={references}
                onChange={(event) => {
                  setReferences(event.target.value);
                  setInputError("");
                  setResults([]);
                  setProgress(null);
                  check.reset();
                }}
                placeholder={"Smith, J. (2024). Article title. https://doi.org/10.1038/nature14539\n10.1000/example-doi"}
                aria-label="References or DOI list"
                aria-invalid={Boolean(inputError)}
                rows={8}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {check.isPending && progress
                    ? `Checked ${progress.completed} of ${progress.total} references`
                    : `${entries.length} ${entries.length === 1 ? "reference" : "references"}`}
                </p>
                <Button type="submit" disabled={check.isPending || !references.trim()}>
                  {check.isPending ? <Spinner /> : <Search />} Check references
                </Button>
              </div>
            </form>
            {inputError && <p className="text-sm text-destructive" role="alert">{inputError}</p>}
            <p className="text-xs text-muted-foreground">
              Clear style markers are compared with your selection. Ambiguous entries are marked unable to verify; this is not a full rule-by-rule style-guide audit. References without a DOI are marked not checked.
            </p>
          </CardContent>
        </Card>

        {(results.length > 0 || check.isPending) && (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Check results</CardTitle>
                <CardDescription>
                  {check.isPending ? "Results appear as each reference is checked." : "Each reference is reported separately."}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {results.length > 0 && (
                <ol className="space-y-3">
                  {results.map((result) => (
                    <ReferenceResult
                      key={`${result.index}-${result.reference}`}
                      result={result}
                      index={result.index}
                      targetStyle={targetStyle}
                    />
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
