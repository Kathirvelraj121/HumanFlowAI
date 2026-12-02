import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Search } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { PageHeader } from "@/components/Common/PageHeader";
import { Spinner } from "@/components/Loader/Loader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { referenceService } from "@/services/ai";
import { CITATION_STYLES, REFERENCE_COUNTS, TOOL_BY_KEY } from "@/utils/constants";

const tool = TOOL_BY_KEY.crossref_references;
const LANGUAGE_KEY = "hw-crossref-language";
const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "ru", label: "Русский" },
  { value: "de", label: "Deutsch" },
];
const COPY = {
  en: {
    title: "Crossref References",
    description: "Find scholarly references for a topic, abstract or research text.",
    language: "Language",
    researchTopic: "Research topic or text",
    inputDescription: "Enter a topic, abstract, or paper excerpt. For longer text, the first 2,000 characters are searched in Crossref. Verify citation details against the linked source. Non-English titles and source names include English translations, with the originals preserved.",
    placeholder: "Paste an abstract or research text, or describe a topic (for example: recent methods for detecting urban heat islands using satellite imagery).",
    citationStyle: "Citation style",
    referenceCount: "Number of references",
    search: "Search Crossref",
    found: "Found {count} scholarly references",
    scholarlyReferences: "{count} scholarly references",
    formattedIn: "Formatted in {style}.",
    translationWarning: "English translation is temporarily unavailable because the translation service quota or rate limit was reached. References are shown with their original metadata. Try again later.",
    viewSource: "View DOI or source",
    guidance: "In-text citation guidance",
  },
  fr: {
    title: "Références Crossref",
    description: "Trouvez des références scientifiques pour un sujet, un résumé ou un texte de recherche.",
    language: "Langue",
    researchTopic: "Sujet ou texte de recherche",
    inputDescription: "Saisissez un sujet, un résumé ou un extrait d’article. Pour les textes plus longs, les 2 000 premiers caractères sont recherchés dans Crossref. Vérifiez les détails des citations à l’aide de la source liée. Les titres et noms de sources non anglais incluent une traduction anglaise, tout en conservant l’original.",
    placeholder: "Collez un résumé ou un texte de recherche, ou décrivez un sujet (par exemple : méthodes récentes de détection des îlots de chaleur urbains par imagerie satellite).",
    citationStyle: "Style de citation",
    referenceCount: "Nombre de références",
    search: "Rechercher dans Crossref",
    found: "{count} références scientifiques trouvées",
    scholarlyReferences: "{count} références scientifiques",
    formattedIn: "Formatées selon le style {style}.",
    translationWarning: "La traduction anglaise est temporairement indisponible, car la limite d’utilisation du service de traduction a été atteinte. Les références sont affichées avec leurs métadonnées d’origine. Réessayez plus tard.",
    viewSource: "Voir le DOI ou la source",
    guidance: "Conseils pour les citations dans le texte",
  },
  ru: {
    title: "Ссылки Crossref",
    description: "Найдите научные источники по теме, аннотации или исследовательскому тексту.",
    language: "Язык",
    researchTopic: "Тема или текст исследования",
    inputDescription: "Введите тему, аннотацию или фрагмент статьи. Для длинного текста в Crossref будут отправлены первые 2 000 символов. Проверьте сведения о цитатах по ссылке на источник. Для названий и источников не на английском добавляется перевод на английский с сохранением оригинала.",
    placeholder: "Вставьте аннотацию или исследовательский текст либо опишите тему (например: современные методы обнаружения городских островов тепла по спутниковым снимкам).",
    citationStyle: "Стиль цитирования",
    referenceCount: "Количество источников",
    search: "Искать в Crossref",
    found: "Найдено научных источников: {count}",
    scholarlyReferences: "Научные источники: {count}",
    formattedIn: "Оформлено в стиле {style}.",
    translationWarning: "Перевод на английский временно недоступен: достигнут лимит использования сервиса. Источники показаны с исходными метаданными. Попробуйте позже.",
    viewSource: "Открыть DOI или источник",
    guidance: "Рекомендации по цитированию в тексте",
  },
  de: {
    title: "Crossref-Referenzen",
    description: "Finden Sie wissenschaftliche Quellen zu einem Thema, Abstract oder Forschungstext.",
    language: "Sprache",
    researchTopic: "Forschungsthema oder -text",
    inputDescription: "Geben Sie ein Thema, einen Abstract oder einen Auszug aus einer Arbeit ein. Bei längeren Texten werden die ersten 2.000 Zeichen in Crossref gesucht. Prüfen Sie die Zitierangaben anhand der verlinkten Quelle. Nicht-englische Titel und Quellenangaben erhalten eine englische Übersetzung; das Original bleibt erhalten.",
    placeholder: "Fügen Sie einen Abstract oder Forschungstext ein oder beschreiben Sie ein Thema (z. B. aktuelle Methoden zur Erkennung urbaner Wärmeinseln anhand von Satellitenbildern).",
    citationStyle: "Zitierstil",
    referenceCount: "Anzahl der Referenzen",
    search: "Crossref durchsuchen",
    found: "{count} wissenschaftliche Referenzen gefunden",
    scholarlyReferences: "{count} wissenschaftliche Referenzen",
    formattedIn: "Formatiert nach {style}.",
    translationWarning: "Die englische Übersetzung ist vorübergehend nicht verfügbar, da das Nutzungslimit des Übersetzungsdienstes erreicht wurde. Die Referenzen werden mit den Originalmetadaten angezeigt. Bitte versuchen Sie es später erneut.",
    viewSource: "DOI oder Quelle anzeigen",
    guidance: "Hinweise zu Zitaten im Text",
  },
};

function getInitialLanguage() {
  try {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    return LANGUAGES.some((language) => language.value === stored) ? stored : "en";
  } catch {
    return "en";
  }
}

export default function CrossrefReferences() {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [style, setStyle] = useState("apa");
  const [referenceCount, setReferenceCount] = useState(10);
  const [language, setLanguage] = useState(getInitialLanguage);
  const copy = COPY[language];
  useEffect(() => {
    const previousLanguage = document.documentElement.lang;
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = previousLanguage;
    };
  }, [language]);
  const search = useMutation({
    mutationFn: referenceService.search,
    onSuccess: (result) => {
      if (result.document_id) {
        queryClient.invalidateQueries({ queryKey: ["history"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      }
      toast.success(copy.found.replace("{count}", result.references.length));
    },
    onError: (error) => toast.error(error.message),
  });

  const result = search.data;
  return (
    <div>
      <PageHeader
        icon={tool.icon}
        tint={tool.tint}
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="crossref-language" className="text-xs font-medium text-white/75">{copy.language}</label>
            <Select
              value={language}
              onValueChange={(value) => {
                setLanguage(value);
                try {
                  localStorage.setItem(LANGUAGE_KEY, value);
                } catch {
                  // Keep the selection active for the current page view.
                }
              }}
            >
              <SelectTrigger id="crossref-language" className="h-9 w-32 bg-surface text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      />
      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>{copy.researchTopic}</CardTitle>
            <CardDescription>
              {copy.inputDescription}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (text.trim().length >= 2) search.mutate({
                  text: text.trim(),
                  style,
                  reference_count: referenceCount,
                  translate_to_english: true,
                });
              }}
            >
              <Textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={7}
                maxLength={20000}
                placeholder={copy.placeholder}
                aria-label={copy.researchTopic}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-5">
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">{copy.citationStyle}</span>
                    <Segmented
                      size="sm"
                      aria-label={copy.citationStyle}
                      options={CITATION_STYLES}
                      value={style}
                      onChange={setStyle}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-muted-foreground">{copy.referenceCount}</span>
                    <Segmented
                      size="sm"
                      aria-label={copy.referenceCount}
                      options={REFERENCE_COUNTS}
                      value={referenceCount}
                      onChange={setReferenceCount}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={search.isPending || text.trim().length < 2}>
                  {search.isPending ? <Spinner /> : <Search />}
                  {copy.search}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {result && (
          <Card>
            <CardHeader className="flex-wrap">
              <div>
                <CardTitle>{copy.scholarlyReferences.replace("{count}", result.references.length)}</CardTitle>
                <CardDescription>
                  {copy.formattedIn.replace("{style}", CITATION_STYLES.find((item) => item.value === result.style)?.label ?? result.style)}
                </CardDescription>
              </div>
              <div className="flex gap-1">
                <CopyButton text={result.output} />
                <ExportMenu content={result.output} title="Crossref-References" />
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {result.translation_warning && (
                <p role="status" className="rounded-[12px] border border-warning bg-warning-soft p-3 text-sm text-foreground">
                  {copy.translationWarning}
                </p>
              )}
              <ol className="list-decimal space-y-4 pl-6">
                {result.references.map((reference, index) => (
                  <li key={`${reference.title}-${index}`} className="pl-1 text-[13.5px] leading-relaxed">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 [overflow-wrap:anywhere]">{reference.citation}</p>
                      <CopyButton text={reference.citation} />
                    </div>
                    {reference.url && (
                      <a className="mt-1 inline-block break-all text-xs text-primary underline" href={reference.url} target="_blank" rel="noreferrer">
                        {copy.viewSource}
                      </a>
                    )}
                  </li>
                ))}
              </ol>
              <div className="rounded-[12px] border border-dashed border-border p-4">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold"><BookOpen className="size-4" /> {copy.guidance}</h2>
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted-foreground">{result.in_text_guidance}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
