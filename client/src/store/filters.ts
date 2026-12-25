import { create } from "zustand";

export const SEARCH_TYPES = [
  { id: "task", label: "Tasks" },
  { id: "event", label: "Events" },
  { id: "note", label: "Notes" },
  { id: "project", label: "Projects" },
  { id: "reminder", label: "Reminders" },
  { id: "habit", label: "Habits" },
  { id: "goal", label: "Goals" },
] as const;

export type SearchType = (typeof SEARCH_TYPES)[number]["id"];
export type StatusFilter = "open" | "completed";

export interface GlobalFilters {
  types: SearchType[];
  statuses: StatusFilter[];
  priorities: number[];
  projectIds: string[];
  tagIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
}

export function createDefaultGlobalFilters(): GlobalFilters {
  return {
    types: SEARCH_TYPES.map((type) => type.id),
    statuses: [],
    priorities: [],
    projectIds: [],
    tagIds: [],
    dateFrom: null,
    dateTo: null,
  };
}

export function hasActiveGlobalFilters(filters: GlobalFilters): boolean {
  return (
    filters.types.length !== SEARCH_TYPES.length ||
    filters.statuses.length > 0 ||
    filters.priorities.length > 0 ||
    filters.projectIds.length > 0 ||
    filters.tagIds.length > 0 ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo)
  );
}

type GlobalFilterState = {
  filters: GlobalFilters;
  setFilters: (filters: GlobalFilters) => void;
  resetFilters: () => void;
};

export const useGlobalFilterStore = create<GlobalFilterState>((set) => ({
  filters: createDefaultGlobalFilters(),
  setFilters: (filters) => set({ filters }),
  resetFilters: () => set({ filters: createDefaultGlobalFilters() }),
}));
