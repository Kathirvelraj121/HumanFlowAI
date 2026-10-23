import { useQuery } from "@tanstack/react-query";
import { systemService } from "@/services/ai";
import { queryKeys } from "./queryKeys";

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: systemService.health,
    refetchInterval: 30_000,
    retry: 1,
  });
}

/** Status of one model: { loaded, available, engine, error } or undefined while loading. */
export function useModelStatus(key) {
  const { data } = useHealth();
  const model = data?.models?.find((m) => m.key === key);
  return model ? { ...model, mode: data.model_mode } : undefined;
}
