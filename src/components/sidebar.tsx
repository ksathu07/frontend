import * as React from "react";
import {
  Activity,
  Cpu,
  GitBranch,
  LayoutDashboard,
  ListTree,
  TerminalSquare,
  Circle,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

export type ViewKey =
  | "dashboard"
  | "processes"
  | "monitor"
  | "tree"
  | "console";

const NAV: {
  key: ViewKey;
  label: string;
  icon: React.ReactNode;
  hint: string;
}[] = [
  { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, hint: "Overview & statistics" },
  { key: "processes", label: "Processes", icon: <ListTree className="h-4 w-4" />, hint: "List, search & control" },
  { key: "monitor", label: "Monitor", icon: <Activity className="h-4 w-4" />, hint: "Live resource telemetry" },
  { key: "tree", label: "Process Tree", icon: <GitBranch className="h-4 w-4" />, hint: "Parent-child hierarchy" },
  { key: "console", label: "Console", icon: <TerminalSquare className="h-4 w-4" />, hint: "Execute & create" },
];

interface SidebarProps {
  view: ViewKey;
  onNavigate: (view: ViewKey) => void;
  online: boolean;
  total: number;
}

export function Sidebar({ view, onNavigate, online, total }: SidebarProps) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-border/70 bg-card/40 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-5 py-5">
        <Logo />
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-tight">ProcMaster</p>
          <p className="text-[11px] text-muted-foreground">Process Console</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {NAV.map((item) => {
          const active = view === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all",
                active
                  ? "bg-primary/15 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
                  active
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border/60 bg-secondary/40 text-muted-foreground group-hover:text-foreground",
                )}
              >
                {item.icon}
              </span>
              <span className="flex flex-col">
                <span>{item.label}</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  {item.hint}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-border/70 p-4">
        <div className="flex items-center justify-between rounded-lg border border-border/60 bg-secondary/30 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Circle
              className={cn(
                "h-2.5 w-2.5",
                online ? "fill-emerald-400 text-emerald-400" : "fill-rose-400 text-rose-400",
              )}
            />
            <span className="text-xs font-medium">
              {online ? "Backend online" : "Backend offline"}
            </span>
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {total} proc
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 px-1 text-[10px] text-muted-foreground">
          <Cpu className="h-3 w-3" />
          <span>21CSC202J · Operating Systems</span>
        </div>
      </div>
    </aside>
  );
}
