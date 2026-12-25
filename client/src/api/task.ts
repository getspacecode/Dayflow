import { gql } from "urql";
import { Area } from "./area";
import { Project } from "./project";
import { Tag } from "./tag";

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
  createdAt?: string | null;
  notificationId?: string | null;
  tags?: Tag[];
}

export const TasksQuery = gql`
  query Tasks {
    tasks {
      id
      title
      note
      priority
      completed
      createdAt
      notificationId
      dueAt
      projectId
      project {
        id
        title
        color
      }
      areaId
      area {
        id
        name
        color
      }
      tags {
        id
        name
      }
    }
  }
`;

export const CompleteTaskDocument = gql`
  mutation CompleteTask($id: ID!, $completed: Boolean!) {
    completeTask(id: $id, completed: $completed)
  }
`;

export const UpdateTaskDocument = gql`
  mutation UpdateTask(
    $id: ID!
    $title: String!
    $note: String
    $dueAt: String!
    $priority: Int
    $projectId: ID
    $areaId: ID
    $reminder: Int
    $repeat: String
    $completed: Boolean
    $tags: [ID!]
  ) {
    updateTask(
      id: $id
      title: $title
      note: $note
      dueAt: $dueAt
      priority: $priority
      projectId: $projectId
      areaId: $areaId
      reminder: $reminder
      repeat: $repeat
      completed: $completed
      tags: $tags
    ) {
      id
      title
      note
      dueAt
      priority
      projectId
      areaId
      reminder
      repeat
      completed
      notificationId
      tags {
        id
        name
      }
    }
  }
`;

export const DeleteTaskDocument = gql`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`;

export const SetTaskNotificationDocument = gql`
  mutation SetTaskNotification($id: ID!, $notificationId: String) {
    setTaskNotificationId(id: $id, notificationId: $notificationId) {
      id
      notificationId
    }
  }
`;

export type SetTaskNotificationData = {
  setTaskNotificationId: {
    id: string;
    notificationId: string | null;
  };
};

export type SetTaskNotificationVars = {
  id: string;
  notificationId: string | null;
};
