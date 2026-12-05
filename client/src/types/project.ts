import { IconData } from "@/data/icons";

type ProjectStatuses = "active" | "completed" | "archived";
export interface Project {
  id?: string;
  userId?: string;
  title: string;
  desc: string;
  color: string;
  icon: IconData;
  status: ProjectStatuses;
  startAt: Date;
  dueAt: Date;
  completedAt: Date | null;
  areaId: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}
