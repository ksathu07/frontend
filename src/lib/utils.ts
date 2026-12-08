import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!bytes || bytes < 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(decimals))} ${sizes[i]}`;
}

export function formatUptime(seconds: number): string {
  if (!seconds || seconds < 0) return "0s";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const parts: string[] = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(" ");
}

export function stateLabel(state: string): string {
  const map: Record<string, string> = {
    R: "Running",
    S: "Sleeping",
    D: "Disk Sleep",
    Z: "Zombie",
    T: "Stopped",
    t: "Tracing",
    X: "Dead",
    K: "Wakekill",
    W: "Waking",
    P: "Parked",
    I: "Idle",
  };
  return map[state] ?? "Unknown";
}

export function stateColor(state: string): string {
  switch (state) {
    case "R":
      return "text-emerald-400 bg-emerald-400/10 border-emerald-400/25";
    case "S":
      return "text-sky-400 bg-sky-400/10 border-sky-400/25";
    case "D":
      return "text-amber-400 bg-amber-400/10 border-amber-400/25";
    case "Z":
      return "text-rose-400 bg-rose-400/10 border-rose-400/25";
    case "T":
    case "t":
      return "text-violet-400 bg-violet-400/10 border-violet-400/25";
    default:
      return "text-slate-400 bg-slate-400/10 border-slate-400/25";
  }
}

export function timeAgoPrefix(pid: number | undefined): string {
  return pid ? `PID ${pid}` : "";
}
