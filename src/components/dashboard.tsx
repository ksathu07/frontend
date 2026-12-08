import * as React from "react";
import {
  Activity,
  Boxes,
  Cpu,
  HardDrive,
  Layers,
  MoonStar,
  Play,
  Skull,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBytes, stateColor, stateLabel } from "@/lib/utils";
import type { ProcessInfo } from "@/types";

const PAGE_SIZE = 4096;

function computeStats(processes: ProcessInfo[]) {
  let running = 0;
  let sleeping = 0;
  let stopped = 0;
  let zombie = 0;
  let memory = 0;
  let threads = 0;
  const users = new Set<string>();
  const states: Record<string, number> = {};

  for (const p of processes) {
    states[p.state] = (states[p.state] ?? 0) + 1;
    if (p.state === "R") running++;
    else if (p.state === "S") sleeping++;
    else if (p.state === "T" || p.state === "t") stopped++;
    else if (p.state === "Z") zombie++;
    memory += (p.rss || 0) * PAGE_SIZE;
    threads += p.threads || 0;
    if (p.user) users.add(p.user);
  }

  return {
    total: processes.length,
    running,
    sleeping,
    stopped,
    zombie,
    memory,
    threads,
    users: users.size,
    states,
  };
}

const STATE_FILL: Record<string, string> = {
  R: "#34d399",
  S: "#38bdf8",
  D: "#fbbf24",
  Z: "#fb7185",
  T: "#a78bfa",
  t: "#a78bfa",
  I: "#64748b",
};

function topN(processes: ProcessInfo[], key: "mem" | "cpu", n = 8) {
  return [...processes]
    .map((p) => ({
      name: p.comm.slice(0, 14),
      value:
        key === "mem"
          ? Math.round(((p.rss || 0) * PAGE_SIZE) / 1024 / 1024)
          : Math.round(((p.utime || 0) + (p.stime || 0)) / 100),
      pid: p.pid,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, n);
}

export function Dashboard({
  processes,
  loading,
}: {
  processes: ProcessInfo[];
  loading: boolean;
}) {
  const stats = React.useMemo(() => computeStats(processes), [processes]);
  const memTop = React.useMemo(() => topN(processes, "mem"), [processes]);
  const cpuTop = React.useMemo(() => topN(processes, "cpu"), [processes]);
  const stateChart = React.useMemo(
    () =>
      Object.entries(stats.states)
        .map(([state, count]) => ({ state, count }))
        .sort((a, b) => b.count - a.count),
    [stats.states],
  );

  if (loading && processes.length === 0) {
    return (
      <div className="grid gap-4 p-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Processes"
          value={stats.total}
          hint={`${stats.threads} threads across system`}
          icon={<Boxes className="h-5 w-5" />}
        />
        <StatCard
          label="Running"
          value={stats.running}
          hint={`${stats.sleeping} sleeping`}
          icon={<Play className="h-5 w-5" />}
          accent="text-emerald-400"
        />
        <StatCard
          label="Memory In Use"
          value={formatBytes(stats.memory, 0)}
          hint={`RSS sum of all processes`}
          icon={<HardDrive className="h-5 w-5" />}
          accent="text-sky-400"
        />
        <StatCard
          label="Zombies"
          value={stats.zombie}
          hint={`${stats.stopped} stopped`}
          icon={<Skull className="h-5 w-5" />}
          accent={stats.zombie > 0 ? "text-rose-400" : "text-muted-foreground"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Process States</CardTitle>
              <p className="text-sm text-muted-foreground">
                Distribution across kernel schedulable states
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="h-3.5 w-3.5" />
              /proc snapshot
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stateChart} barCategoryGap="28%">
                <XAxis
                  dataKey="state"
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(s) => stateLabel(s as string).split(" ")[0]}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <RTooltip
                  cursor={{ fill: "rgba(148,163,184,0.08)" }}
                  contentStyle={{
                    background: "hsl(222 44% 9%)",
                    border: "1px solid hsl(217 33% 20%)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  formatter={(v: number, _n, item) => [
                    `${v} processes`,
                    stateLabel((item?.payload as { state: string })?.state ?? ""),
                  ]}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stateChart.map((entry) => (
                    <Cell
                      key={entry.state}
                      fill={STATE_FILL[entry.state] ?? "#64748b"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Facts</CardTitle>
            <p className="text-sm text-muted-foreground">
              Aggregated from running processes
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <FactRow
              icon={<Users className="h-4 w-4" />}
              label="Active users"
              value={stats.users}
            />
            <FactRow
              icon={<Layers className="h-4 w-4" />}
              label="Total threads"
              value={stats.threads}
            />
            <FactRow
              icon={<MoonStar className="h-4 w-4" />}
              label="Sleeping"
              value={stats.sleeping}
            />
            <FactRow
              icon={<Cpu className="h-4 w-4" />}
              label="Running"
              value={stats.running}
            />
            <div className="flex flex-wrap gap-2 pt-2">
              {stateChart.slice(0, 6).map((s) => (
                <span
                  key={s.state}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${stateColor(
                    s.state,
                  )}`}
                >
                  {stateLabel(s.state)}
                  <span className="tabular-nums opacity-80">{s.count}</span>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TopChart
          title="Top Processes by Memory"
          subtitle="Resident set size (MB)"
          data={memTop}
          color="#38bdf8"
        />
        <TopChart
          title="Top Processes by CPU Time"
          subtitle="Accumulated user+system (ticks/100)"
          data={cpuTop}
          color="#a78bfa"
        />
      </div>
    </div>
  );
}

function FactRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/50 bg-secondary/20 px-3 py-2.5">
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {icon}
        {label}
      </span>
      <span className="font-mono text-sm font-semibold tabular-nums">
        {value}
      </span>
    </div>
  );
}

function TopChart({
  title,
  subtitle,
  data,
  color,
}: {
  title: string;
  subtitle: string;
  data: { name: string; value: number; pid: number }[];
  color: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No data
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                stroke="#94a3b8"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <RTooltip
                cursor={{ fill: "rgba(148,163,184,0.08)" }}
                contentStyle={{
                  background: "hsl(222 44% 9%)",
                  border: "1px solid hsl(217 33% 20%)",
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(v: number) => [v, title.includes("Memory") ? "MB" : "×100 ticks"]}
                labelFormatter={(label, payload) =>
                  `${label} · PID ${
                    (payload?.[0]?.payload as { pid?: number })?.pid ?? "?"
                  }`
                }
              />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} fill={color} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
