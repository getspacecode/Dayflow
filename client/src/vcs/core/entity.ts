import type { EntityData, EntityType, MergeConflict } from "./types";

export type MergeRule = "last-writer" | "text" | "set" | "manual";

export interface EntityDef {
  type: EntityType;
  label: string;
  schemaVersion: number;
  title: (data: EntityData) => string;
  fields: Record<string, MergeRule>;
  validateRefs?: (data: EntityData, existingIds: Set<string>) => EntityData;
}

const registry = new Map<string, EntityDef>();

export function defineEntity(def: EntityDef) {
  registry.set(def.type, def);
}

export function getEntityDef(type: string): EntityDef | null {
  return registry.get(type) ?? null;
}

export function isVersionedType(type: string) {
  return registry.has(type);
}

export function entityDefs() {
  return Array.from(registry.values());
}

export function entityTitle(type: string, data: EntityData | null | undefined) {
  if (!data) return "Deleted item";
  const def = registry.get(type);
  if (def) return def.title(data);
  return String(data.title ?? data.name ?? data.id ?? type);
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const entries = Object.keys(value as Record<string, unknown>)
    .sort()
    .map(
      (key) =>
        `${JSON.stringify(key)}:${stableStringify((value as Record<string, unknown>)[key])}`,
    );
  return `{${entries.join(",")}}`;
}

export function contentHash(data: unknown): string {
  const input = stableStringify(data);
  let high = 0x811c9dc5;
  let low = 0x9e3779b9;
  for (let index = 0; index < input.length; index++) {
    const code = input.charCodeAt(index);
    high ^= code;
    high = Math.imul(high, 0x01000193) >>> 0;
    low = Math.imul(low ^ code, 0x85ebca6b) >>> 0;
  }
  return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
}

export function parseData(raw: string | null | undefined): EntityData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function jsonEqual(a: unknown, b: unknown) {
  return stableStringify(a) === stableStringify(b);
}

export function mergeSets(base: unknown, mine: unknown, theirs: unknown): string[] {
  const b = Array.isArray(base) ? base : [];
  const m = Array.isArray(mine) ? mine : [];
  const t = Array.isArray(theirs) ? theirs : [];
  const bSet = new Set(b);
  const mSet = new Set(m);
  const tSet = new Set(t);
  const removed = new Set<string>();
  for (const item of b) {
    const removedMine = !mSet.has(item);
    const removedTheirs = !tSet.has(item);
    if (removedMine || removedTheirs) removed.add(String(item));
  }
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of [...m, ...t]) {
    const key = String(item);
    if (seen.has(key) || removed.has(key) || (!mSet.has(item) && !tSet.has(item))) continue;
    seen.add(key);
    out.push(key);
  }
  void bSet;
  return out;
}

interface EditHunk {
  start: number;
  end: number;
  lines: string[];
}

function diffHunks(base: string[], changed: string[]): EditHunk[] {
  const n = base.length;
  const m = changed.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = base[i] === changed[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const hunks: EditHunk[] = [];
  let i = 0;
  let j = 0;
  let current: EditHunk | null = null;
  const flush = () => {
    if (current && (current.start !== current.end || current.lines.length)) hunks.push(current);
    current = null;
  };
  while (i < n || j < m) {
    if (i < n && j < m && base[i] === changed[j]) {
      flush();
      i++;
      j++;
      continue;
    }
    if (!current) current = { start: i, end: i, lines: [] };
    const deleteBase = i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1]);
    if (deleteBase) {
      i++;
      current.end = i;
    } else {
      current.lines.push(changed[j]);
      j++;
    }
  }
  flush();
  return hunks;
}

export function diff3Text(baseText: string, mineText: string, theirsText: string): { result: string; conflict: boolean } {
  if (mineText === theirsText) return { result: mineText, conflict: false };
  if (mineText === baseText) return { result: theirsText, conflict: false };
  if (theirsText === baseText) return { result: mineText, conflict: false };
  const base = baseText.split("\n");
  const mine = mineText.split("\n");
  const theirs = theirsText.split("\n");
  const mineHunks = diffHunks(base, mine);
  const theirsHunks = diffHunks(base, theirs);
  const changes = [
    ...mineHunks.map((hunk) => ({ ...hunk, side: "mine" as const })),
    ...theirsHunks.map((hunk) => ({ ...hunk, side: "theirs" as const })),
  ].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: string[] = [];
  let cursor = 0;
  for (let index = 0; index < changes.length; index++) {
    const change = changes[index];
    const overlapping = changes.filter(
      (other, otherIndex) =>
        otherIndex !== index &&
        other.side !== change.side &&
        other.start < change.end &&
        change.start < other.end,
    );
    if (overlapping.length) {
      const peer = overlapping[0];
      if (jsonEqual(peer.lines, change.lines) && peer.start === change.start && peer.end === change.end) {
        continue;
      }
      return { result: `${mineText}`, conflict: true };
    }
    if (change.start < cursor) {
      return { result: mineText, conflict: true };
    }
    while (cursor < change.start) merged.push(base[cursor++]);
    merged.push(...change.lines);
    cursor = change.end;
  }
  while (cursor < base.length) merged.push(base[cursor++]);
  return { result: merged.join("\n"), conflict: false };
}

export function pickNewer(mine: EntityData, theirs: EntityData): EntityData {
  const mineTime = Number(mine.updatedAt ? Date.parse(String(mine.updatedAt)) : 0) || 0;
  const theirsTime = Number(theirs.updatedAt ? Date.parse(String(theirs.updatedAt)) : 0) || 0;
  if (mineTime !== theirsTime) return mineTime > theirsTime ? mine : theirs;
  return stableStringify(mine) >= stableStringify(theirs) ? mine : theirs;
}

export function mergeFields(
  def: EntityDef,
  base: EntityData | null,
  mine: EntityData,
  theirs: EntityData,
): { result: EntityData; conflicts: { field: string; base: any; mine: any; theirs: any }[] } {
  const result: EntityData = {};
  const conflicts: { field: string; base: any; mine: any; theirs: any }[] = [];
  const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)]);
  for (const key of keys) {
    const b = base?.[key];
    const m = mine[key];
    const t = theirs[key];
    if (jsonEqual(m, t)) {
      if (m !== undefined) result[key] = m;
      continue;
    }
    if (jsonEqual(m, b)) {
      if (t !== undefined) result[key] = t;
      continue;
    }
    if (jsonEqual(t, b)) {
      if (m !== undefined) result[key] = m;
      continue;
    }
    const rule = def.fields[key] ?? "last-writer";
    if (rule === "set") {
      result[key] = mergeSets(b, m, t);
    } else if (rule === "text") {
      const text = diff3Text(String(b ?? ""), String(m ?? ""), String(t ?? ""));
      if (text.conflict) conflicts.push({ field: key, base: b, mine: m, theirs: t });
      else result[key] = text.result;
    } else if (rule === "manual") {
      conflicts.push({ field: key, base: b, mine: m, theirs: t });
    } else {
      const winner = pickNewer(mine, theirs);
      result[key] = winner[key];
    }
  }
  return { result, conflicts };
}

export function mergeEntityData(
  def: EntityDef,
  base: EntityData | null,
  mine: EntityData,
  theirs: EntityData,
  entityId: string,
) {
  const merged = mergeFields(def, base, mine, theirs);
  const conflict: MergeConflict | null = merged.conflicts.length
    ? {
        entityId,
        entityType: def.type,
        title: def.title(mine),
        kind: "edit",
        field: merged.conflicts[0].field,
        base,
        mine,
        theirs,
        mineDeleted: false,
        theirsDeleted: false,
      }
    : null;
  return { data: merged.result, conflicts: merged.conflicts, conflict };
}
