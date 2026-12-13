export interface Task {
  id?: string;
  title: string;
  note?: string | null;
  dueAt?: string | null;
  priority?: number;
  projectId?: string | null;
  areaId?: string;
  reminder?: number | null;
  repeat?: string | null;
  completed?: boolean;
  tags?: string[];
}
