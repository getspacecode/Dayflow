import { getEntityDef } from "@/vcs/core/entity";

export function typeLabel(type: string) {
  const def = getEntityDef(type);
  if (def) return def.label;
  return type
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function relativeTime(value: string | number | null | undefined) {
  if (!value) return "just now";
  const time = typeof value === "number" ? value : Date.parse(value);
  if (Number.isNaN(time)) return "just now";
  const diff = Date.now() - time;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(time).toLocaleDateString();
}

export function shortId(id: string | null | undefined) {
  return id ? id.slice(-7) : "-------";
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateTime(value: string | number) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function initials(name: string | null | undefined) {
  if (!name) return "DF";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "D") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "F");
}
