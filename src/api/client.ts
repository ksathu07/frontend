import type {
  ApiResult,
  HealthResponse,
  MonitorSample,
  MonitorStartResponse,
  ProcessInfo,
  ProcessListResponse,
  ProcessTreeResponse,
  SearchResponse,
} from "@/types";

const API_BASE = "/api";

/* ------------------------------------------------------------------ */
/* Wire types (exact JSON emitted by the C backend)                    */
/* ------------------------------------------------------------------ */

interface WireProcess {
  pid: number;
  ppid: number;
  state: string;
  state_name: string;
  comm: string;
  cmdline: string;
  user: string;
  uid: number;
  threads: number;
  utime_ticks: number;
  stime_ticks: number;
  cpu_seconds: number;
  vsize_bytes: number;
  rss_pages: number;
  rss_bytes: number;
}

interface WireTreeNode {
  pid: number;
  ppid: number;
  state: string;
  state_name: string;
  comm: string;
  children: WireTreeNode[];
}

interface WireMonitorSample {
  monitor_id: number;
  pid: number;
  cpu_percent: number;
  mem_percent: number;
  state: string;
  state_name: string;
  timestamp_ms: number;
}

/* ------------------------------------------------------------------ */
/* Adapters: backend wire format -> frontend view types                */
/* ------------------------------------------------------------------ */

function toProcess(p: WireProcess): ProcessInfo {
  return {
    pid: p.pid,
    ppid: p.ppid,
    state: p.state,
    comm: p.comm,
    cmdline: p.cmdline,
    user: p.user,
    threads: p.threads,
    utime: p.utime_ticks,
    stime: p.stime_ticks,
    vsize: p.vsize_bytes,
    rss: p.rss_pages,
  };
}

function flattenTree(rootPid: number, root: WireTreeNode): ProcessTreeResponse {
  const nodes: ProcessTreeResponse["nodes"] = [];
  const stack: WireTreeNode[] = [root];

  while (stack.length > 0) {
    const node = stack.pop()!;
    nodes.push({
      pid: node.pid,
      ppid: node.ppid,
      state: node.state,
      comm: node.comm,
      children: node.children.map((child) => child.pid),
    });
    for (let i = node.children.length - 1; i >= 0; i--) {
      stack.push(node.children[i]);
    }
  }

  return { root: rootPid, nodes };
}

/* ------------------------------------------------------------------ */
/* Transport                                                           */
/* ------------------------------------------------------------------ */

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const message =
      (data as { error?: string; message?: string })?.error ||
      (data as { message?: string })?.message ||
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  return data as T;
}

/* ------------------------------------------------------------------ */
/* Public API (stable surface consumed by the app)                     */
/* ------------------------------------------------------------------ */

export const api = {
  health: () => request<HealthResponse>("/health"),

  listProcesses: async (user?: string): Promise<ProcessListResponse> => {
    const qs = user ? `?user=${encodeURIComponent(user)}` : "";
    const data = await request<{ processes: WireProcess[]; count: number }>(
      `/processes${qs}`,
    );
    const processes = (data.processes ?? []).map(toProcess);
    return { processes, count: data.count ?? processes.length };
  },

  getProcess: async (pid: number): Promise<ProcessInfo> => {
    const data = await request<WireProcess>(`/processes/${pid}`);
    return toProcess(data);
  },

  search: async (
    query: string,
    type: "name" | "pid" = "name",
  ): Promise<SearchResponse> => {
    if (type === "pid") {
      const process = await api.getProcess(Number(query));
      return { results: [process], count: 1 };
    }
    const data = await request<{ results: WireProcess[]; count: number }>(
      `/processes/search?name=${encodeURIComponent(query)}`,
    );
    const results = (data.results ?? []).map(toProcess);
    return { results, count: data.count ?? results.length };
  },

  createProcess: () => request<ApiResult>("/processes", { method: "POST" }),

  execute: (command: string, background = false) =>
    request<ApiResult>("/processes/execute", {
      method: "POST",
      body: JSON.stringify({ command, background }),
    }),

  suspend: (pid: number) =>
    request<ApiResult>(`/processes/${pid}/suspend`, { method: "POST" }),

  resume: (pid: number) =>
    request<ApiResult>(`/processes/${pid}/resume`, { method: "POST" }),

  terminate: (pid: number, force = false) =>
    request<ApiResult>(`/processes/${pid}/terminate`, {
      method: "POST",
      body: JSON.stringify({ force }),
    }),

  tree: async (root = 1): Promise<ProcessTreeResponse> => {
    const data = await request<WireTreeNode>(`/tree?pid=${root}`);
    return flattenTree(root, data);
  },

  startMonitor: (pid: number, interval = 1000) =>
    request<MonitorStartResponse>("/monitor", {
      method: "POST",
      body: JSON.stringify({ pid, interval_ms: interval }),
    }),

  getMonitorSample: async (monitorId: number): Promise<MonitorSample> => {
    const data = await request<WireMonitorSample>(`/monitor/${monitorId}`);
    return {
      pid: data.pid,
      cpu_percent: data.cpu_percent,
      mem_percent: data.mem_percent,
      state: data.state,
      timestamp: data.timestamp_ms,
    };
  },

  stopMonitor: (monitorId: number) =>
    request<ApiResult>(`/monitor/${monitorId}`, { method: "DELETE" }),
};
