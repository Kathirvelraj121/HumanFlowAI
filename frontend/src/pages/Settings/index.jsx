import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Cloud, Eye, EyeOff, Monitor, Moon, RefreshCw, Settings as SettingsIcon, Sun, Zap } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/Common/PageHeader";
import { ConfirmDialog } from "@/components/Modal/ConfirmDialog";
import { Spinner } from "@/components/Loader/Loader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/context/SettingsContext";
import { useHealth } from "@/hooks/useHealth";
import { queryKeys } from "@/hooks/queryKeys";
import { aiService, historyService, settingsService, systemService } from "@/services/ai";
import { CITATION_STYLES, HUMANIZER_MODES, PARAPHRASE_MODES } from "@/utils/constants";

function Row({ title, description, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 max-w-md">
        <p className="text-[13.5px] font-medium">{title}</p>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function PickSelect({ value, onChange, options, className = "w-48" }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={className}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function CloudCard() {
  const { settings, update } = useSettings();
  const [testing, setTesting] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const provider = settings.cloud_provider || "none";

  const testConnection = async () => {
    if (provider === "none") return;
    const key = provider === "groq" ? settings.groq_api_key : (provider === "openai" ? settings.openai_api_key : settings.gemini_api_key);
    if (!key) {
      toast.error(`Please enter a ${provider.toUpperCase()} API key first.`);
      return;
    }
    const model = provider === "groq" ? settings.groq_model : (provider === "openai" ? settings.openai_model : settings.gemini_model);
    setTesting(true);
    try {
      const res = await settingsService.testCloud({ provider, api_key: key, model });
      if (res.ok) {
        toast.success(res.message);
      } else {
        toast.error(`Test failed: ${res.message}`);
      }
    } catch (e) {
      toast.error(e.message || "Could not test connection");
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between w-full">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="size-5 text-primary" />
              Cloud AI (Optional)
            </CardTitle>
            <CardDescription>
              Accelerate rewriting to sub-second speeds using free or paid cloud APIs.
            </CardDescription>
          </div>
          <Badge variant={provider !== "none" ? "success" : "muted"}>
            {provider !== "none" ? `${provider.toUpperCase()} Active` : "Local model only"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        <Row
          title="Cloud Provider"
          description="When active, rewriting runs through the cloud in ~0.5s instead of your local CPU."
        >
          <Select value={provider} onValueChange={(val) => update({ cloud_provider: val })}>
            <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Off (Local Model Only)</SelectItem>
              <SelectItem value="groq">Groq (Ultra-Fast & Free Llama 3.3)</SelectItem>
              <SelectItem value="gemini">Google Gemini (Gemini 2.0 Flash)</SelectItem>
              <SelectItem value="openai">OpenAI (GPT-4o Mini)</SelectItem>
            </SelectContent>
          </Select>
        </Row>

        {provider !== "none" && (
          <>
            <Row
              title={`${provider.toUpperCase()} API Key`}
              description={
                provider === "groq"
                  ? "Get a free key at console.groq.com (free 14,400 requests/day)."
                  : provider === "gemini"
                  ? "Get a free key at aistudio.google.com."
                  : "From platform.openai.com/api-keys."
              }
            >
              <div className="flex items-center gap-2 w-72">
                <Input
                  type={showKey ? "text" : "password"}
                  placeholder={provider === "groq" ? "gsk_..." : (provider === "gemini" ? "AIzaSy..." : "sk-...")}
                  value={
                    provider === "groq" ? settings.groq_api_key : (provider === "openai" ? settings.openai_api_key : settings.gemini_api_key)
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (provider === "groq") update({ groq_api_key: val });
                    else if (provider === "openai") update({ openai_api_key: val });
                    else if (provider === "gemini") update({ gemini_api_key: val });
                  }}
                  className="h-9 font-mono text-xs"
                />
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowKey(!showKey)}
                  title={showKey ? "Hide key" : "Show key"}
                >
                  {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </Button>
              </div>
            </Row>

            <Row
              title="Cloud Model"
              description="Default model used for generation."
            >
              <Input
                placeholder="Model name"
                className="h-9 w-64 font-mono text-xs"
                value={
                  provider === "groq" ? settings.groq_model : (provider === "openai" ? settings.openai_model : settings.gemini_model)
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (provider === "groq") update({ groq_model: val });
                  else if (provider === "openai") update({ openai_model: val });
                  else if (provider === "gemini") update({ gemini_model: val });
                }}
              />
            </Row>

            <Row
              title="Test Connection"
              description="Send a 1-word test request to verify your key and check network latency."
            >
              <Button
                variant="secondary"
                size="sm"
                onClick={testConnection}
                disabled={testing}
                className="gap-2"
              >
                {testing ? <Spinner className="size-3" /> : <Zap className="size-3" />}
                {testing ? "Testing..." : "Test API Key"}
              </Button>
            </Row>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function ModelsCard() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useHealth();
  const reload = useMutation({
    mutationFn: systemService.reloadModel,
    onSuccess: (m) => { qc.invalidateQueries({ queryKey: queryKeys.health }); m.loaded ? toast.success(`${m.feature} model loaded`) : toast.error(m.error || "Model still unavailable"); },
  });
  return (
    <Card>
      <CardHeader>
        <div><CardTitle>AI models</CardTitle><CardDescription>What the server is running right now.</CardDescription></div>
        {data && <Badge variant={data.model_mode === "full" ? "success" : "warning"}>{data.model_mode === "full" ? "Full models" : "Lite engines"}</Badge>}
      </CardHeader>
      <CardContent>
        {isError && <p className="text-[13px] text-danger">Can't reach the server. Start the backend on port 8000.</p>}
        {isLoading && <Spinner />}
        {data && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
              {[["Version", data.version], ["Environment", data.environment], ["Database", data.database], ["Device", data.device]].map(([k, v]) => (
                <div key={k} className="rounded-[12px] bg-muted/60 px-3 py-2"><p className="text-xs text-muted-foreground">{k}</p><p className="font-medium capitalize">{v}</p></div>
              ))}
            </div>
            <ul className="divide-y divide-border">
              {data.models.map((m) => (
                <li key={m.key} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium">{m.feature}</p>
                    <p className="truncate text-xs text-muted-foreground">{m.name}</p>
                    {m.error && <p className="mt-0.5 truncate text-xs text-danger" title={m.error}>{m.error}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={m.loaded ? "success" : m.error ? "danger" : "muted"}>
                      {m.loaded ? "Loaded" : m.error ? "Failed" : data.model_mode === "full" ? "Loads on first use" : m.key === "translator" ? "Off" : "Lite engine"}
                    </Badge>
                    {m.error && (
                      <Button variant="ghost" size="icon-sm" aria-label={`Retry ${m.feature}`} onClick={() => reload.mutate(m.key)} disabled={reload.isPending}><RefreshCw /></Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            {data.model_mode !== "full" && (
              <p className="mt-4 rounded-[12px] bg-primary-soft px-4 py-3 text-[13px] text-primary">
                Set <code className="font-semibold">MODEL_MODE=full</code> in <code className="font-semibold">backend/.env</code> and restart to use the Hugging Face models. The first run downloads about 14 GB.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function Settings() {
  const qc = useQueryClient();
  const { settings, update } = useSettings();
  const [confirm, setConfirm] = useState(false);
  const { data: languages = [] } = useQuery({ queryKey: queryKeys.languages, queryFn: aiService.languages, staleTime: Infinity });
  const clear = useMutation({
    mutationFn: historyService.clear,
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["history"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); toast.success(`Deleted ${r.deleted} documents`); },
  });
  const clearDrafts = () => {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("hw-draft:") || k === "hw-bibliography").forEach((k) => localStorage.removeItem(k));
      toast.success("Drafts and bibliography cleared from this browser");
    } catch {
      toast.error("Browser storage isn't available");
    }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader icon={SettingsIcon} title="Settings" description="Changes save automatically." />
      <div className="space-y-5">
        <Card>
          <CardHeader><div><CardTitle>Appearance</CardTitle><CardDescription>How HumanWrite looks on this device.</CardDescription></div></CardHeader>
          <CardContent className="divide-y divide-border">
            <Row title="Theme">
              <Segmented aria-label="Theme" value={settings.theme} onChange={(theme) => update({ theme })}
                options={[{ value: "light", label: <span className="flex items-center gap-1.5"><Sun className="size-3.5" />Light</span> }, { value: "dark", label: <span className="flex items-center gap-1.5"><Moon className="size-3.5" />Dark</span> }, { value: "system", label: <span className="flex items-center gap-1.5"><Monitor className="size-3.5" />System</span> }]} />
            </Row>
            <Row title="Editor text size" description="Applies to every editor and result.">
              <div className="flex w-56 items-center gap-3">
                <Slider value={[settings.editor_font_size]} min={12} max={24} step={1} onValueChange={([v]) => update({ editor_font_size: v })} aria-label="Editor text size" />
                <span className="tabular w-10 text-right text-[13px] text-muted-foreground">{settings.editor_font_size}px</span>
              </div>
            </Row>
            <Row title="Reduce motion" description="Turn off animations and transitions.">
              <Switch checked={settings.reduce_motion} onCheckedChange={(v) => update({ reduce_motion: v })} aria-label="Reduce motion" />
            </Row>
            <Row title="Show text statistics" description="Word, sentence and reading-time counts under editors.">
              <Switch checked={settings.show_statistics} onCheckedChange={(v) => update({ show_statistics: v })} aria-label="Show text statistics" />
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><div><CardTitle>Defaults</CardTitle><CardDescription>What each tool starts with.</CardDescription></div></CardHeader>
          <CardContent className="divide-y divide-border">
            <Row title="Humanizer tone"><PickSelect value={settings.default_humanizer_mode} onChange={(v) => update({ default_humanizer_mode: v })} options={HUMANIZER_MODES} /></Row>
            <Row title="Paraphraser mode"><PickSelect value={settings.default_paraphrase_mode} onChange={(v) => update({ default_paraphrase_mode: v })} options={PARAPHRASE_MODES} /></Row>
            <Row title="Citation style"><PickSelect value={settings.default_citation_style} onChange={(v) => update({ default_citation_style: v })} options={CITATION_STYLES} /></Row>
            <Row title="Translate into">
              <PickSelect value={settings.default_target_language} onChange={(v) => update({ default_target_language: v })} options={languages.map((l) => ({ value: l.code, label: l.name }))} />
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><div><CardTitle>Data</CardTitle><CardDescription>Your documents are stored in this workspace's database.</CardDescription></div></CardHeader>
          <CardContent className="divide-y divide-border">
            <Row title="Save results to history" description="When off, new runs aren't stored. Existing history stays.">
              <Switch checked={settings.auto_save_history} onCheckedChange={(v) => update({ auto_save_history: v })} aria-label="Save results to history" />
            </Row>
            <Row title="Clear drafts in this browser" description="Removes unsent text and your bibliography from local storage.">
              <Button variant="secondary" onClick={clearDrafts}>Clear drafts</Button>
            </Row>
            <Row title="Delete all history" description="Permanently deletes every saved document.">
              <Button variant="destructive" onClick={() => setConfirm(true)}>Delete history</Button>
            </Row>
          </CardContent>
        </Card>

        <CloudCard />
        <ModelsCard />
      </div>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} destructive confirmLabel="Delete history" title="Delete all history?"
        description="This permanently deletes every saved document. It can't be undone." onConfirm={() => { clear.mutate(); setConfirm(false); }} />
    </div>
  );
}
