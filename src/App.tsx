import * as React from "react";
import { Sidebar, type ViewKey } from "@/components/sidebar";
import { Header } from "@/components/header";
import { Dashboard } from "@/components/dashboard";
import { ProcessTable } from "@/components/process-table";
import { MonitorView } from "@/components/monitor-view";
import { TreeView } from "@/components/tree-view";
import { ConsoleView } from "@/components/console-view";
import { ProcessDetails } from "@/components/process-details";
import { api } from "@/api/client";
import { useProcesses } from "@/hooks/use-processes";
import type { ProcessInfo } from "@/types";

const TITLES: Record<ViewKey, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Real-time overview of the Linux process table",
  },
  processes: {
    title: "Processes",
    subtitle: "Inspect, search and control every running process",
  },
  monitor: {
    title: "Live Monitor",
    subtitle: "Stream CPU and memory telemetry from /proc",
  },
  tree: {
    title: "Process Tree",
    subtitle: "Visualise the parent-child hierarchy",
  },
  console: {
    title: "Console",
    subtitle: "Create processes and execute programs via system calls",
  },
};

export default function App() {
  const [view, setView] = React.useState<ViewKey>("dashboard");
  const [selected, setSelected] = React.useState<ProcessInfo | null>(null);
  const [online, setOnline] = React.useState(false);

  const { processes, loading, error, lastUpdated, refetch } = useProcesses({
    refreshMs: 3000,
  });

  React.useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        await api.health();
        if (active) setOnline(true);
      } catch {
        if (active) setOnline(false);
      }
    };
    check();
    const t = setInterval(check, 8000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);

  React.useEffect(() => {
    if (error) setOnline(false);
    else if (!loading) setOnline(true);
  }, [error, loading]);

  const handleSelect = (p: ProcessInfo) => {
    setSelected(p);
  };

  const meta = TITLES[view];

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        view={view}
        onNavigate={setView}
        online={online}
        total={processes.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          lastUpdated={lastUpdated}
          onRefresh={refetch}
          refreshing={loading}
        />

        <main className="flex-1 overflow-auto scrollbar-thin">
          {view === "dashboard" && (
            <Dashboard processes={processes} loading={loading} />
          )}
          {view === "processes" && (
            <ProcessTable
              processes={processes}
              loading={loading}
              onSelect={handleSelect}
              selectedPid={selected?.pid}
              refetch={refetch}
            />
          )}
          {view === "monitor" && <MonitorView processes={processes} />}
          {view === "tree" && <TreeView />}
          {view === "console" && <ConsoleView refetch={refetch} />}
        </main>
      </div>

      <ProcessDetails
        process={selected}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
        refetch={refetch}
      />
    </div>
  );
}
