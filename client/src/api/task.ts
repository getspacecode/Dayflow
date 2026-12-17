import { Area } from "./area";
import { Project } from "./project";

export interface Task {
  id?: string;
  title: string;
  note?: string | null;
  dueAt: string | Date;
  priority?: number;
  project?: Project;
  area?: Area;
  projectId?: string | null;
  areaId?: string;
  reminder?: number | null;
  repeat?: string | null;
  completed?: boolean;
  tags?: string[];
}
