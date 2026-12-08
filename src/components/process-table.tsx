import * as React from "react";
import {
  ArrowDownUp,
  Loader2,
  Pause,
  Play,
  Search,
  Skull,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn, formatBytes, stateColor, stateLabel } from "@/lib/utils";
import { useProcessActions } from "@/hooks/use-process-actions";
import type { ProcessInfo } from "@/types";

const PAGE_SIZE = 4096;

type SortKey = "pid" | "ppid" | "comm" | "rss" | "cpu" | "threads" | "user";
type StateFilter = "all" | "running" | "sleeping" | "stopped" | "zombie";

interface ProcessTableProps {
  processes: ProcessInfo[];
  loading: boolean;
  onSelect: (p: ProcessInfo) => void;
  selectedPid?: number;
  refetch: () => void;
}

function cpuTicks(p: ProcessInfo) {
  return (p.utime || 0) + (p.stime || 0);
}

export function ProcessTable({
  processes,
  loading,
  onSelect,
  selectedPid,
  refetch,
}: ProcessTableProps) {
  const [query, setQuery] = React.useState("");
  const [filter, setFilter] = React.useState<StateFilter>("all");
  const [sortKey, setSortKey] = React.useState<SortKey>("cpu");
  const [asc, setAsc] = React.useState(false);
  const actions = useProcessActions(refetch);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = processes;
    if (q) {
      list = list.filter(
        (p) =>
          p.comm.toLowerCase().includes(q) ||
          p.cmdline.toLowerCase().includes(q) ||
          String(p.pid).includes(q) ||
          p.user.toLowerCase().includes(q),
      );
    }
    if (filter !== "all") {
      list = list.filter((p) => {
        if (filter === "running") return p.state === "R";
        if (filter === "sleeping") return p.state === "S";
        if (filter === "stopped") return p.state === "T" || p.state === "t";
        if (filter === "zombie") return p.state === "Z";
        return true;
      });
    }
    const sorted = [...list].sort((a, b) => {
      let av: number | string;
      let bv: number | string;
      switch (sortKey) {
        case "cpu":
          av = cpuTicks(a);
          bv = cpuTicks(b);
          break;
        case "rss":
          av = a.rss;
          bv = b.rss;
          break;
        case "threads":
          av = a.threads;
          bv = b.threads;
          break;
        case "comm":
          av = a.comm.toLowerCase();
          bv = b.comm.toLowerCase();
          break;
        case "user":
          av = a.user;
          bv = b.user;
          break;
        default:
          av = a[sortKey];
          bv = b[sortKey];
      }
      if (av < bv) return asc ? -1 : 1;
      if (av > bv) return asc ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [processes, query, filter, sortKey, asc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setAsc((v) => !v);
    else {
      setSortKey(key);
      setAsc(false);
    }
  }

  const filters: { key: StateFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "running", label: "Running" },
    { key: "sleeping", label: "Sleeping" },
    { key: "stopped", label: "Stopped" },
    { key: "zombie", label: "Zombie" },
  ];

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, command, PID or user…"
            className="pl-9 pr-9"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                filter === f.key
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
          <Badge variant="secondary" className="ml-1">
            {filtered.length} shown
          </Badge>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="max-h-[calc(100vh-19rem)] overflow-auto scrollbar-thin">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
              <tr className="border-b border-border/70 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <Th onClick={() => toggleSort("pid")} active={sortKey === "pid"}>PID</Th>
                <Th onClick={() => toggleSort("ppid")} active={sortKey === "ppid"}>PPID</Th>
                <Th onClick={() => toggleSort("comm")} active={sortKey === "comm"}>Process</Th>
                <Th>State</Th>
                <Th onClick={() => toggleSort("user")} active={sortKey === "user"}>User</Th>
                <Th onClick={() => toggleSort("threads")} active={sortKey === "threads"} className="text-right">Threads</Th>
                <Th onClick={() => toggleSort("rss")} active={sortKey === "rss"} className="text-right">Memory</Th>
                <Th onClick={() => toggleSort("cpu")} active={sortKey === "cpu"} className="text-right">CPU Time</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {loading && processes.length === 0 ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/40">
                    <td colSpan={9} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded bg-secondary/50" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-16 text-center text-muted-foreground">
                    No processes match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isSelected = p.pid === selectedPid;
                  return (
                    <tr
                      key={p.pid}
                      onClick={() => onSelect(p)}
                      className={cn(
                        "cursor-pointer border-b border-border/40 transition-colors hover:bg-secondary/40",
                        isSelected && "bg-primary/10",
                      )}
                    >
                      <td className="px-4 py-3 font-mono tabular-nums">{p.pid}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-muted-foreground">
                        {p.ppid}
                      </td>
                      <td className="max-w-[22rem] px-4 py-3">
                        <div className="truncate font-medium">{p.comm}</div>
                        <div className="truncate font-mono text-xs text-muted-foreground">
                          {p.cmdline || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                            stateColor(p.state),
                          )}
                        >
                          {stateLabel(p.state)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{p.user || "—"}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {p.threads}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatBytes((p.rss || 0) * PAGE_SIZE, 1)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-muted-foreground">
                        {(cpuTicks(p) / 100).toFixed(2)}s
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className="flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {actions.busyPid === p.pid ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          ) : (
                            <>
                              <IconBtn
                                title="Suspend (SIGSTOP)"
                                onClick={() => actions.suspend(p.pid)}
                              >
                                <Pause className="h-3.5 w-3.5" />
                              </IconBtn>
                              <IconBtn
                                title="Resume (SIGCONT)"
                                onClick={() => actions.resume(p.pid)}
                              >
                                <Play className="h-3.5 w-3.5" />
                              </IconBtn>
                              <IconBtn
                                title="Terminate (SIGTERM)"
                                onClick={() => actions.terminate(p.pid, false)}
                                danger
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </IconBtn>
                              <IconBtn
                                title="Force kill (SIGKILL)"
                                onClick={() => actions.terminate(p.pid, true)}
                                danger
                              >
                                <Skull className="h-3.5 w-3.5" />
                              </IconBtn>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Th({
  children,
  onClick,
  active,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <th className={cn("px-4 py-3 font-medium", className)}>
      {onClick ? (
        <button
          onClick={onClick}
          className={cn(
            "inline-flex items-center gap-1 transition-colors hover:text-foreground",
            active && "text-foreground",
          )}
        >
          {children}
          <ArrowDownUp className="h-3 w-3" />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function IconBtn({
  children,
  title,
  onClick,
  danger,
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn(
            "h-8 w-8",
            danger
              ? "text-rose-400/80 hover:bg-rose-400/10 hover:text-rose-400"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{title}</TooltipContent>
    </Tooltip>
  );
}
