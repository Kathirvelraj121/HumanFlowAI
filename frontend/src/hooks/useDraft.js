import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { historyService } from "@/services/ai";

const storageKey = (tool) => `hw-draft:${tool}`;

function readDraft(tool) {
  try {
    return localStorage.getItem(storageKey(tool)) || "";
  } catch {
    return "";
  }
}

/**
 * The input text of a tool page. Priority on mount:
 *   1. text handed over via router state (dashboard composer, "send to tool")
 *   2. ?doc=<id> — reopen a history document
 *   3. the last unsent draft for this tool (localStorage)
 */
export function useDraft(tool) {
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const handed = location.state?.text;
  const [text, setText] = useState(() => handed ?? readDraft(tool));
  const [loadedDoc, setLoadedDoc] = useState(null);

  useEffect(() => {
    if (handed !== undefined) {
      setText(handed);
      // Clear the state so a refresh doesn't re-apply it.
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handed]);

  useEffect(() => {
    const id = params.get("doc");
    if (!id) return;
    historyService.get(id).then((doc) => {
      setText(doc.input_text);
      setLoadedDoc(doc);
      params.delete("doc");
      setParams(params, { replace: true });
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(storageKey(tool), text);
      } catch { /* storage unavailable: drafts just won't persist */ }
    }, 400);
    return () => clearTimeout(t);
  }, [tool, text]);

  return [text, setText, loadedDoc];
}
