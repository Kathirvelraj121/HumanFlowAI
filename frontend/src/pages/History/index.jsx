import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Ellipsis, ExternalLink, History as HistoryIcon, Search, SearchX, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/Common/PageHeader";
import { EmptyState } from "@/components/Common/EmptyState";
import { EngineBadge } from "@/components/Common/EngineBadge";
import { DocumentRow } from "@/components/Cards/DocumentRow";
import { CopyButton } from "@/components/Buttons/CopyButton";
import { ExportMenu } from "@/components/Buttons/ExportMenu";
import { ConfirmDialog } from "@/components/Modal/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { queryKeys } from "@/hooks/queryKeys";
import { historyService } from "@/services/ai";
import { TOOL_BY_KEY, TOOLS } from "@/utils/constants";
import { formatDate, formatNumber } from "@/utils/format";
import { cn } from "@/utils/cn";

const PAGE_SIZE = 12;

function useHistoryMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["history"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const update = useMutation({ mutationFn: ({ id, ...body }) => historyService.update(id, body), onSuccess: refresh, onError: (e) => toast.error(e.message) });
  const remove = useMutation({ mutationFn: historyService.remove, onSuccess: () => { refresh(); toast.success("Document deleted"); }, onError: (e) => toast.error(e.message) });
  const clear = useMutation({ mutationFn: historyService.clear, onSuccess: (r) => { refresh(); toast.success(`Deleted ${r.deleted} documents`); }, onError: (e) => toast.error(e.message) });
  return { update, remove, clear };
}

function DocumentDialog({ id, onClose, mutations }) {
  const navigate = useNavigate();
  const { data: doc, isLoading } = useQuery({ queryKey: queryKeys.document(id), queryFn: () => historyService.get(id), enabled: !!id });
  const [title, setTitle] = useState("");
  useEffect(() => setTitle(doc?.title ?? ""), [doc?.title]);
  const tool = doc && TOOL_BY_KEY[doc.tool];
  const rename = () => title.trim() && title !== doc.title && mutations.update.mutate({ id, title: title.trim() });

  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl">
        {isLoading || !doc ? (
          <div className="space-y-3"><Skeleton className="h-7 w-2/3" /><Skeleton className="h-64" /></div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle asChild>
                <input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={rename} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  className="-ml-2 w-full rounded-lg bg-transparent px-2 py-1 text-lg font-semibold outline-none hover:bg-muted focus:bg-muted" aria-label="Document title" />
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-2">
                <span>{tool?.label}</span><span aria-hidden>/</span>
                <span>{formatDate(doc.created_at, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</span><span aria-hidden>/</span>
                <span>{formatNumber(doc.word_count)} words</span>
                <EngineBadge engine={doc.engine} model={doc.engine} durationMs={doc.duration_ms} />
              </DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="output">
              <div className="flex items-center justify-between gap-2">
                <TabsList>
                  <TabsTrigger value="output">Result</TabsTrigger>
                  <TabsTrigger value="input">Original</TabsTrigger>
                </TabsList>
                <div className="flex items-center gap-0.5">
                  <CopyButton text={doc.output_text} />
                  <ExportMenu content={doc.output_text} title={doc.title} />
                  <Button variant="ghost" size="icon-sm" aria-label={doc.is_favorite ? "Remove from favorites" : "Add to favorites"}
                    onClick={() => mutations.update.mutate({ id, is_favorite: !doc.is_favorite })}>
                    <Star className={cn(doc.is_favorite && "fill-warning text-warning")} />
                  </Button>
                </div>
              </div>
              {["output", "input"].map((k) => (
                <TabsContent key={k} value={k} className="scrollbar-thin mt-3 max-h-[50vh] overflow-y-auto rounded-[14px] border border-border p-5">
                  <div className="hw-prose whitespace-pre-wrap">{k === "output" ? doc.output_text : doc.input_text}</div>
                </TabsContent>
              ))}
            </Tabs>
            <div className="mt-5 flex justify-between gap-2">
              <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => { mutations.remove.mutate(id); onClose(); }}><Trash2 /> Delete</Button>
              {tool && doc.tool !== "citation" && (
                <Button onClick={() => navigate(`${tool.path}?doc=${id}`)}><ExternalLink /> Open in {tool.label}</Button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function History() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [tool, setTool] = useState(null);
  const [favorites, setFavorites] = useState(false);
  const [page, setPage] = useState(1);
  const [confirmClear, setConfirmClear] = useState(false);
  const mutations = useHistoryMutations();
  const openId = params.get("open");

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const query = { page, page_size: PAGE_SIZE, tool: tool || undefined, search: debounced || undefined, favorites: favorites || undefined };
  const { data, isLoading, isFetching } = useQuery({ queryKey: queryKeys.history(query), queryFn: () => historyService.list(query), placeholderData: keepPreviousData });
  const filtered = !!(tool || debounced || favorites);

  const open = (doc) => setParams({ open: doc.id });
  const close = () => { params.delete("open"); setParams(params, { replace: true }); };

  return (
    <div>
      <PageHeader icon={HistoryIcon} title="History" description="Every run is saved here. Search, favorite, reopen or download." tint="primary"
        actions={data?.total > 0 && <Button variant="secondary" onClick={() => setConfirmClear(true)}><Trash2 /> Delete all</Button>} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" placeholder="Search titles and text" aria-label="Search history" />
        </div>
        <div className="scrollbar-thin flex max-w-full gap-1.5 overflow-x-auto pb-0.5">
          {[{ key: null, label: "All" }, ...TOOLS].map((t) => (
            <button key={t.key ?? "all"} onClick={() => { setTool(t.key); setPage(1); }}
              className={cn("h-8 shrink-0 rounded-full px-3 text-[13px] font-medium transition-colors", tool === t.key ? "bg-foreground text-background" : "bg-surface text-muted-foreground ring-1 ring-border hover:text-foreground")}>
              {t.label}
            </button>
          ))}
          <button onClick={() => { setFavorites((f) => !f); setPage(1); }} aria-pressed={favorites}
            className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors", favorites ? "bg-warning-soft text-warning ring-1 ring-warning/30" : "bg-surface text-muted-foreground ring-1 ring-border hover:text-foreground")}>
            <Star className={cn("size-3.5", favorites && "fill-warning")} /> Favorites
          </button>
        </div>
      </div>

      <Card className={cn("p-2 transition-opacity", isFetching && !isLoading && "opacity-70")}>
        {isLoading ? (
          <div className="space-y-2 p-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : !data?.items.length ? (
          filtered
            ? <EmptyState icon={SearchX} title="No matching documents" description="Try a different search or filter." action={<Button variant="secondary" size="sm" onClick={() => { setSearch(""); setTool(null); setFavorites(false); }}>Clear filters</Button>} />
            : <EmptyState icon={HistoryIcon} title="Your history is empty" description="Run any tool and the result is saved here automatically. You can turn this off in Settings." />
        ) : (
          data.items.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} onOpen={open} actions={
              <div className="flex items-center">
                <Button variant="ghost" size="icon-sm" aria-label={doc.is_favorite ? "Remove from favorites" : "Add to favorites"}
                  onClick={() => mutations.update.mutate({ id: doc.id, is_favorite: !doc.is_favorite })}>
                  <Star className={cn(doc.is_favorite && "fill-warning text-warning")} />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="More actions"><Ellipsis /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem onSelect={() => open(doc)}><ExternalLink /> Open</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-danger data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger" onSelect={() => mutations.remove.mutate(doc.id)}><Trash2 /> Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            } />
          ))
        )}
      </Card>

      {data?.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-[13px] text-muted-foreground">
          <span className="tabular">{formatNumber(data.total)} documents, page {data.page} of {data.pages}</span>
          <div className="flex gap-1.5">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft /> Previous</Button>
            <Button variant="secondary" size="sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>Next <ChevronRight /></Button>
          </div>
        </div>
      )}

      <DocumentDialog id={openId} onClose={close} mutations={mutations} />
      <ConfirmDialog open={confirmClear} onOpenChange={setConfirmClear} destructive confirmLabel="Delete all"
        title="Delete all history?" description={`This permanently deletes ${formatNumber(data?.total)} documents. Exports you've downloaded are not affected.`}
        loading={mutations.clear.isPending} onConfirm={() => { mutations.clear.mutate(); setConfirmClear(false); }} />
    </div>
  );
}
