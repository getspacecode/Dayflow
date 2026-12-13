export interface AreaProject {
  id: string;
  title: string;
  color: string;
  areaName?: string;
  done?: number;
  total?: number;
}

export interface AreaTask {
  id: string;
  title: string;
  dueAt: string | null;
  completed: boolean;
}

export interface Area {
  id?: string;
  name: string;
  color: string;
  icon: string;
  projectsCount?: number;
  openItemsCount?: number;
  projects?: AreaProject[];
  unprojectedTasks?: AreaTask[];
}
