import { useQuery } from "@tanstack/react-query";
import { healthService } from "@/services/ai";
import { queryKeys } from "./queryKeys";

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: healthService.health,
    refetchInterval: 30_000,
    retry: 1,
  });
}
