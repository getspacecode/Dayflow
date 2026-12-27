import type { MergeResolution } from "@/vcs/core/engine";

let resolutions: Record<string, MergeResolution> = {};
let editingEntityId: string | null = null;

export function getDraftResolutions() {
  return resolutions;
}

export function setDraftResolution(entityId: string, resolution: MergeResolution | null) {
  if (!resolution) {
    const next = { ...resolutions };
    delete next[entityId];
    resolutions = next;
    return;
  }
  resolutions = { ...resolutions, [entityId]: resolution };
}

export function clearDraftResolutions() {
  resolutions = {};
  editingEntityId = null;
}

export function setEditingConflict(entityId: string | null) {
  editingEntityId = entityId;
}

export function getEditingConflict() {
  return editingEntityId;
}
