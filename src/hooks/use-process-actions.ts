import * as React from "react";
import { api } from "@/api/client";
import { useToast } from "@/components/ui/toast";

export function useProcessActions(onDone?: () => void) {
  const { toast } = useToast();
  const [busyPid, setBusyPid] = React.useState<number | null>(null);

  const run = React.useCallback(
    async (
      pid: number,
      fn: () => Promise<{ message: string }>,
      successTitle: string,
    ) => {
      setBusyPid(pid);
      try {
        const res = await fn();
        toast({ variant: "success", title: successTitle, description: res.message });
        onDone?.();
      } catch (e) {
        toast({
          variant: "error",
          title: "Operation failed",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        setBusyPid(null);
      }
    },
    [onDone, toast],
  );

  return {
    busyPid,
    suspend: (pid: number) => run(pid, () => api.suspend(pid), `Suspended PID ${pid}`),
    resume: (pid: number) => run(pid, () => api.resume(pid), `Resumed PID ${pid}`),
    terminate: (pid: number, force = false) =>
      run(pid, () => api.terminate(pid, force), force ? `Killed PID ${pid}` : `Terminated PID ${pid}`),
  };
}
