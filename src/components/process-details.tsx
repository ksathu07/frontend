import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pause, Play, Skull, Trash2 } from "lucide-react";
import { formatBytes, stateColor, stateLabel } from "@/lib/utils";
import { useProcessActions } from "@/hooks/use-process-actions";
import type { ProcessInfo } from "@/types";

const PAGE_SIZE = 4096;

interface ProcessDetailsProps {
  process: ProcessInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  refetch: () => void;
}

export function ProcessDetails({
  process,
  open,
  onOpenChange,
  refetch,
}: ProcessDetailsProps) {
  const actions = useProcessActions(refetch);

  if (!process) return null;

  const cpu = ((process.utime + process.stime) / 100).toFixed(2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <span className="font-mono">{process.comm}</span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${stateColor(
                process.state,
              )}`}
            >
              {stateLabel(process.state)}
            </span>
          </DialogTitle>
          <DialogDescription className="font-mono">
            {process.cmdline || "(no command line)"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="PID" value={process.pid} mono />
          <Field label="Parent PID" value={process.ppid} mono />
          <Field label="Owner" value={process.user || "—"} />
          <Field label="Threads" value={process.threads} mono />
          <Field
            label="Resident Memory"
            value={formatBytes((process.rss || 0) * PAGE_SIZE)}
            mono
          />
          <Field
            label="Virtual Memory"
            value={formatBytes(process.vsize || 0)}
            mono
          />
          <Field label="CPU Time" value={`${cpu}s`} mono />
          <Field label="User Time" value={`${(process.utime / 100).toFixed(2)}s`} mono />
          <Field label="System Time" value={`${(process.stime / 100).toFixed(2)}s`} mono />
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => actions.suspend(process.pid)}
          >
            <Pause className="h-4 w-4" /> Suspend
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => actions.resume(process.pid)}
          >
            <Play className="h-4 w-4" /> Resume
          </Button>
          <div className="flex-1" />
          <Button
            variant="destructive"
            size="sm"
            onClick={() => actions.terminate(process.pid, false)}
          >
            <Trash2 className="h-4 w-4" /> Terminate
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => actions.terminate(process.pid, true)}
          >
            <Skull className="h-4 w-4" /> Force Kill
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-secondary/20 px-3 py-2.5">
      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className={`mt-0.5 text-sm font-semibold ${mono ? "font-mono tabular-nums" : ""}`}>
        {value}
      </p>
    </div>
  );
}
