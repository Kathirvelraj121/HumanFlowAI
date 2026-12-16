import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { fileService } from "@/services/ai";

export const ACCEPTED_FILES = ".txt,.md,.docx,.pdf";

/** Extract text from an uploaded file on the server, then hand it to `onText`. */
export function useFileImport(onText) {
  return useMutation({
    mutationFn: fileService.extract,
    onSuccess: (res) => {
      onText(res.text);
      toast.success(`Imported ${res.filename}`, {
        description: res.truncated ? "The file was longer than 20,000 characters, so the rest was cut." : `${res.stats.words} words`,
      });
    },
    onError: (err) => toast.error(err.message),
  });
}
