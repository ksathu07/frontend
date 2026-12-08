import * as React from "react";
import {
  Activity,
  Gauge,
  MemoryStick,
  Square,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/stat-card";
import { api } from "@/api/client";
import { useToast } from "@/components/ui/toast";
import { cn, stateColor, stateLabel } from "@/lib/utils";
import type { ProcessInfo } from "@/types";

interface Point {
  t: string;
  cpu: number;
  mem: number;
}

const MAX_POINTS = 60;

export function MonitorView({ processes }: { processes: ProcessInfo[] }) {
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState<ProcessInfo | null>(null);
  const [monitorId, setMonitorId] = React.useState<number | null>(null);
  const [data, setData] = React.useState<Point[]>([]);
  const [latest, setLatest] = React.useState<{
    cpu: number;
    mem: number;
    state: string;
  } | null>(null);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? processes.filter(
          (p) =>
            p.comm.toLowerCase().includes(q) || String(p.pid).includes(q),
        )
      : processes;
    return [...base]
      .sort((a, b) => a.pid - b.pid)
      .slice(0, 40);
  }, [processes, query]);

  React.useEffect(() => {
    if (monitorId === null) return;
    let active = true;
    const tick = async () => {
      try {
        const s = await api.getMonitorSample(monitorId);
        if (!active) return;
        if (s.state === "X") {
          toast({
            variant: "info",
            title: "Process ended",
            description: "Monitoring stopped because the process exited.",
          });
          setMonitorId(null);
          return;
        }
        setLatest({ cpu: s.cpu_percent, mem: s.mem_percent, state: s.state });
        setData((prev) => {
          const next = [
            ...prev,
            {
              t: new Date().toLocaleTimeString(),
              cpu: Number(s.cpu_percent.toFixed(2)),
              mem: Number(s.mem_percent.toFixed(2)),
            },
          ];
          return next.slice(-MAX_POINTS);
        });
      } catch {
        /* transient errors ignored during streaming */
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [monitorId, toast]);

  async function start() {
    if (!selected) return;
    try {
      const res = await api.startMonitor(selected.pid, 1000);
      if (!res.success) throw new Error(res.error || "Failed to start");
      setMonitorId(res.monitor_id);
      setData([]);
      setLatest(null);
      toast({
        variant: "success",
        title: "Monitoring started",
        description: `Streaming telemetry for PID ${selected.pid}`,
      });
    } catch (e) {
      toast({
        variant: "error",
        title: "Cannot monitor",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  }

  async function stop() {
    if (monitorId !== null) {
      try {
        await api.stopMonitor(monitorId);
      } catch {
        /* ignore */
      }
    }
    setMonitorId(null);
  }

  return (
    <div className="space-y-6 p-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Select Process</CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose a target to stream live resource usage
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter processes…"
            />
            <div className="max-h-72 space-y-1 overflow-auto scrollbar-thin pr-1">
              {filtered.map((p) => (
                <button
                  key={p.pid}
                  onClick={() => setSelected(p)}
                  disabled={monitorId !== null}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:opacity-60",
                    selected?.pid === p.pid
                      ? "border-primary/40 bg-primary/10"
                      : "border-border/50 hover:bg-secondary/40",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {p.pid}
                    </span>
                    <span className="truncate">{p.comm}</span>
                  </span>
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      p.state === "R" ? "bg-emerald-400" : "bg-sky-400/60",
                    )}
                  />
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No matches
                </p>
              )}
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                className="flex-1"
                onClick={start}
                disabled={!selected || monitorId !== null}
              >
                <Zap className="h-4 w-4" /> Start
              </Button>
              <Button
                variant="outline"
                onClick={stop}
                disabled={monitorId === null}
              >
                <Square className="h-4 w-4" /> Stop
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="CPU Usage"
              value={latest ? `${latest.cpu.toFixed(1)}%` : "—"}
              hint={selected ? `PID ${selected.pid}` : "No target"}
              icon={<Gauge className="h-5 w-5" />}
              accent="text-emerald-400"
            />
            <StatCard
              label="Memory Usage"
              value={latest ? `${latest.mem.toFixed(2)}%` : "—"}
              hint="of total system RAM"
              icon={<MemoryStick className="h-5 w-5" />}
              accent="text-sky-400"
            />
            <StatCard
              label="State"
              value={latest ? stateLabel(latest.state) : "—"}
              hint={monitorId !== null ? "Live streaming" : "Idle"}
              icon={<Activity className="h-5 w-5" />}
              accent={
                latest ? stateColor(latest.state).split(" ")[0] : "text-muted-foreground"
              }
            />
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Live Resource Telemetry</CardTitle>
                <p className="text-sm text-muted-foreground">
                  CPU and memory sampled once per second from /proc
                </p>
              </div>
              <span
                className={cn(
                  "flex items-center gap-2 text-xs font-medium",
                  monitorId !== null ? "text-emerald-400" : "text-muted-foreground",
                )}
              >
                <span className="relative flex h-2.5 w-2.5">
                  {monitorId !== null && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  )}
                  <span
                    className={cn(
                      "relative inline-flex h-2.5 w-2.5 rounded-full",
                      monitorId !== null ? "bg-emerald-400" : "bg-slate-500",
                    )}
                  />
                </span>
                {monitorId !== null ? "LIVE" : "STOPPED"}
              </span>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="cpuFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="memFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(217 33% 18%)" />
                  <XAxis
                    dataKey="t"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={40}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    unit="%"
                  />
                  <RTooltip
                    contentStyle={{
                      background: "hsl(222 44% 9%)",
                      border: "1px solid hsl(217 33% 20%)",
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cpu"
                    name="CPU %"
                    stroke="#34d399"
                    strokeWidth={2}
                    fill="url(#cpuFill)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="mem"
                    name="MEM %"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fill="url(#memFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
