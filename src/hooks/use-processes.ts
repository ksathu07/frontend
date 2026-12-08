import * as React from "react";
import { api } from "@/api/client";
import type { ProcessInfo } from "@/types";

interface UseProcessesOptions {
  refreshMs?: number;
  enabled?: boolean;
}

export function useProcesses({
  refreshMs = 3000,
  enabled = true,
}: UseProcessesOptions = {}) {
  const [processes, setProcesses] = React.useState<ProcessInfo[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState<Date | null>(null);

  const fetchProcesses = React.useCallback(async () => {
    try {
      const data = await api.listProcesses();
      setProcesses(data.processes ?? []);
      setError(null);
      setLastUpdated(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load processes");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!enabled) return;
    fetchProcesses();
    const timer = setInterval(fetchProcesses, refreshMs);
    return () => clearInterval(timer);
  }, [enabled, refreshMs, fetchProcesses]);

  return { processes, loading, error, lastUpdated, refetch: fetchProcesses };
}
