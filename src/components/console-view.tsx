import * as React from "react";
import { CornerDownLeft, Plus, TerminalSquare, Trash } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api } from "@/api/client";
import { cn } from "@/lib/utils";

interface LogLine {
  id: number;
  kind: "command" | "success" | "error" | "info";
  text: string;
  time: string;
}

const PRESETS = [
  { label: "List files", cmd: "ls -la" },
  { label: "Kernel info", cmd: "uname -a" },
  { label: "Uptime", cmd: "uptime" },
  { label: "Disk usage", cmd: "df -h" },
  { label: "Who", cmd: "whoami" },
  { label: "Process count", cmd: "ps -e --no-headers" },
];

export function ConsoleView({ refetch }: { refetch: () => void }) {
  const [command, setCommand] = React.useState("");
  const [background, setBackground] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [log, setLog] = React.useState<LogLine[]>([
    {
      id: 0,
      kind: "info",
      text: "ProcMaster console ready. Commands are executed with fork() + execvp() on the server.",
      time: new Date().toLocaleTimeString(),
    },
  ]);
  const idRef = React.useRef(1);

  function push(kind: LogLine["kind"], text: string) {
    setLog((prev) => [
      ...prev,
      { id: idRef.current++, kind, text, time: new Date().toLocaleTimeString() },
    ]);
  }

  async function runCommand(cmd?: string) {
    const c = (cmd ?? command).trim();
    if (!c) return;
    setBusy(true);
    push("command", `$ ${c}${background ? "  &" : ""}`);
    setCommand("");
    try {
      const res = await api.execute(c, background);
      push(res.success ? "success" : "error", res.message);
      refetch();
    } catch (e) {
      push("error", e instanceof Error ? e.message : "Execution failed");
    } finally {
      setBusy(false);
    }
  }

  async function createProcess() {
    setBusy(true);
    push("command", "create_process()  # fork + wait handshake");
    try {
      const res = await api.createProcess();
      push(res.success ? "success" : "error", res.message);
      refetch();
    } catch (e) {
      push("error", e instanceof Error ? e.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4 p-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <p className="text-sm text-muted-foreground">
            Spawn demo processes or run shell commands
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button className="w-full" onClick={createProcess} disabled={busy}>
            <Plus className="h-4 w-4" /> Create Process (fork)
          </Button>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={background}
                onChange={(e) => setBackground(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background accent-primary"
              />
              Run in background
            </label>
          </div>

          <div className="space-y-2 border-t border-border/60 pt-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Quick presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.cmd}
                  onClick={() => runCommand(p.cmd)}
                  disabled={busy}
                  className="rounded-full border border-border/70 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <TerminalSquare className="h-4 w-4 text-primary" />
            <CardTitle>Output</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLog([])}
            className="text-muted-foreground"
          >
            <Trash className="h-3.5 w-3.5" /> Clear
          </Button>
        </CardHeader>
        <CardContent>
          <div className="h-[26rem] overflow-auto rounded-lg border border-border/60 bg-black/40 p-4 font-mono text-xs scrollbar-thin">
            {log.length === 0 && (
              <p className="text-muted-foreground">No output yet.</p>
            )}
            {log.map((line) => (
              <div key={line.id} className="flex gap-3 py-0.5">
                <span className="shrink-0 text-muted-foreground/60">
                  {line.time}
                </span>
                <span
                  className={cn(
                    "whitespace-pre-wrap break-all",
                    line.kind === "command" && "text-sky-300",
                    line.kind === "success" && "text-emerald-300",
                    line.kind === "error" && "text-rose-300",
                    line.kind === "info" && "text-muted-foreground",
                  )}
                >
                  {line.text}
                </span>
              </div>
            ))}
            {busy && (
              <div className="flex gap-3 py-0.5 text-muted-foreground">
                <span className="shrink-0 opacity-60">···</span>
                <span className="animate-pulse">working…</span>
              </div>
            )}
          </div>

          <form
            className="mt-4 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              runCommand();
            }}
          >
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-primary">
                $
              </span>
              <Input
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Enter a command, e.g. ls -la /proc"
                className="pl-8 font-mono"
                disabled={busy}
              />
            </div>
            <Button type="submit" disabled={busy || !command.trim()}>
              <CornerDownLeft className="h-4 w-4" /> Run
            </Button>
          </form>

          <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">fork()</Badge>
            <Badge variant="outline">execvp()</Badge>
            <Badge variant="outline">waitpid()</Badge>
            <span>System calls used by the backend</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
