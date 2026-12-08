export interface ProcessInfo {
  pid: number;
  ppid: number;
  state: string;
  comm: string;
  cmdline: string;
  utime: number;
  stime: number;
  vsize: number;
  rss: number;
  threads: number;
  user: string;
  cpu_percent?: number;
  mem_percent?: number;
}

export interface ProcessListResponse {
  processes: ProcessInfo[];
  count: number;
}

export interface SearchResponse {
  results: ProcessInfo[];
  count: number;
}

export interface ApiResult {
  success: boolean;
  pid: number;
  message: string;
  error?: string;
}

export interface ProcessTreeNode {
  pid: number;
  ppid: number;
  state: string;
  comm: string;
  children: number[];
}

export interface ProcessTreeResponse {
  root: number;
  nodes: ProcessTreeNode[];
}

export interface MonitorSample {
  pid: number;
  cpu_percent: number;
  mem_percent: number;
  state: string;
  timestamp: number;
}

export interface MonitorStartResponse {
  success: boolean;
  monitor_id: number;
  error?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
}
