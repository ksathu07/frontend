import * as React from "react";
import { ChevronRight, GitBranch, RefreshCw, Server } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/api/client";
import { useToast } from "@/components/ui/toast";
import { cn, stateColor, stateLabel } from "@/lib/utils";
import type { ProcessTreeResponse } from "@/types";

export function TreeView() {
  const { toast } = useToast();
  const [rootPid, setRootPid] = React.useState("1");
  const [tree, setTree] = React.useState<ProcessTreeResponse | null>(null);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(
    async (pid?: number) => {
      setLoading(true);
      try {
        const res = await api.tree(pid);
        setTree(res);
      } catch (e) {
        toast({
          variant: "error",
          title: "Failed to load tree",
          description: e instanceof Error ? e.message : "Unknown error",
        });
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  React.useEffect(() => {
    load(Number(rootPid) || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nodeMap = React.useMemo(() => {
    const m = new Map<number, ProcessTreeResponse["nodes"][number]>();
    tree?.nodes.forEach((n) => m.set(n.pid, n));
    return m;
  }, [tree]);

  const reachable = React.useMemo(() => {
    if (!tree) return new Set<number>();
    const seen = new Set<number>();
    const walk = (pid: number) => {
      if (seen.has(pid)) return;
      seen.add(pid);
      const node = nodeMap.get(pid);
      node?.children.forEach(walk);
    };
    walk(tree.root);
    return seen;
  }, [tree, nodeMap]);

  return (
    <div className="space-y-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-48">
          <Server className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={rootPid}
            onChange={(e) => setRootPid(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="Root PID"
            className="pl-9 font-mono"
          />
        </div>
        <Button onClick={() => load(Number(rootPid) || undefined)} disabled={loading}>
          <GitBranch className="h-4 w-4" /> Build Tree
        </Button>
        <Button
          variant="outline"
          onClick={() => load(Number(rootPid) || undefined)}
          disabled={loading}
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
        {tree && (
          <span className="text-sm text-muted-foreground">
            {reachable.size} nodes · root {tree.root}
          </span>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Process Hierarchy</CardTitle>
          <p className="text-sm text-muted-foreground">
            Parent-child relationships read from the kernel task tree
          </p>
        </CardHeader>
        <CardContent>
          {!tree ? (
            <div className="space-y-2 py-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-8 animate-pulse rounded-lg bg-secondary/40"
                  style={{ marginLeft: `${i * 16}px` }}
                />
              ))}
            </div>
          ) : (
            <TreeNode
              pid={tree.root}
              nodeMap={nodeMap}
              depth={0}
              visited={new Set()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TreeNode({
  pid,
  nodeMap,
  depth,
  visited,
}: {
  pid: number;
  nodeMap: Map<number, ProcessTreeResponse["nodes"][number]>;
  depth: number;
  visited: Set<number>;
}) {
  const [open, setOpen] = React.useState(depth < 2);
  const node = nodeMap.get(pid);
  const isVisited = visited.has(pid);

  if (!node) {
    return (
      <div className="py-1 font-mono text-sm text-muted-foreground" style={{ paddingLeft: depth * 20 }}>
        PID {pid} (gone)
      </div>
    );
  }

  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className="group flex items-center gap-2 rounded-lg py-1.5 pr-2 hover:bg-secondary/40"
        style={{ paddingLeft: depth * 20 + 4 }}
      >
        <button
          onClick={() => setOpen((v) => !v)}
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-transform",
            !hasChildren && "invisible",
            open && "rotate-90",
          )}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-xs text-muted-foreground">
          {node.pid}
        </span>
        <span className="text-sm font-medium">{node.comm}</span>
        <span
          className={cn(
            "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium",
            stateColor(node.state),
          )}
        >
          {stateLabel(node.state)}
        </span>
        {hasChildren && (
          <span className="text-[11px] text-muted-foreground">
            {node.children.length} children
          </span>
        )}
      </div>
      {open && hasChildren && !isVisited && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child}
              pid={child}
              nodeMap={nodeMap}
              depth={depth + 1}
              visited={new Set([...visited, pid])}
            />
          ))}
        </div>
      )}
    </div>
  );
}
