import { createContext, useCallback, useContext, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { settingsService } from "@/services/ai";
import { queryKeys } from "@/hooks/queryKeys";

const DEFAULTS = {
  theme: "light",
  default_humanizer_mode: "standard",
  default_paraphrase_mode: "standard",
  default_citation_style: "apa",
  default_target_language: "spa_Latn",
  auto_save_history: true,
  show_statistics: true,
  editor_font_size: 16,
  reduce_motion: false,
  cloud_provider: "none",
  groq_api_key: "",
  groq_model: "llama-3.3-70b-versatile",
  openai_api_key: "",
  openai_model: "gpt-4o-mini",
  gemini_api_key: "",
  gemini_model: "gemini-2.0-flash",
};

const SettingsContext = createContext({ settings: DEFAULTS, update: () => {}, isLoading: true });

function applyTheme(theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem("hw-theme", theme);
  } catch { /* ignore */ }
}

export function SettingsProvider({ children }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: queryKeys.settings, queryFn: settingsService.get, staleTime: Infinity });
  const settings = useMemo(() => ({ ...DEFAULTS, ...data }), [data]);

  const mutation = useMutation({
    mutationFn: settingsService.save,
    onMutate: async (next) => {
      await qc.cancelQueries({ queryKey: queryKeys.settings });
      const prev = qc.getQueryData(queryKeys.settings);
      qc.setQueryData(queryKeys.settings, next);
      return { prev };
    },
    onError: (err, _next, ctx) => {
      qc.setQueryData(queryKeys.settings, ctx?.prev);
      toast.error(`Settings not saved: ${err.message}`);
    },
  });

  const update = useCallback((patch) => mutation.mutate({ ...settings, ...patch }), [mutation, settings]);

  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", settings.reduce_motion);
    document.documentElement.style.setProperty("--editor-font-size", `${settings.editor_font_size}px`);
  }, [settings.reduce_motion, settings.editor_font_size]);

  const value = useMemo(() => ({ settings, update, isLoading, isSaving: mutation.isPending }), [settings, update, isLoading, mutation.isPending]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
