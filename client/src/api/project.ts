import { IconData } from "@/data/icons";
import { Task } from "./task";
import { Area } from "./area";

type ProjectStatuses = "active" | "completed" | "paused";

export interface Project {
  id?: string;
  title: string;
  desc?: string;
  color: string;
  status: ProjectStatuses;
  tasks?: Task[];
  dueAt?: Date;
  areaId?: string;
  area?: Area;
}
