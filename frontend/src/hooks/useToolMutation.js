import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

/**
 * React Query mutation for a writing tool. Shows errors as toasts and
 * refreshes dashboard + history caches when a run is saved.
 */
export function useToolMutation(fn, { successMessage, onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      if (data?.document_id) {
        qc.invalidateQueries({ queryKey: ["dashboard"] });
        qc.invalidateQueries({ queryKey: ["history"] });
      }
      if (successMessage) toast.success(successMessage);
      onSuccess?.(data, vars);
    },
    onError: (err) => {
      toast.error(err.message || "Something went wrong.", {
        description: err.code === "model_unavailable" ? "Start the backend with MODEL_MODE=full to use this model." : undefined,
      });
    },
  });
}
