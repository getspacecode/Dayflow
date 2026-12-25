import { gql } from "urql";
import { Task } from "./task";
import { Area } from "./area";

export type ProjectStatuses = "active" | "completed" | "paused";

export interface Project {
  id?: string;
  title: string;
  desc?: string | null;
  color: string;
  status: ProjectStatuses;
  tasks?: Task[];
  dueAt?: string | Date | null;
  areaId?: string;
  area?: Area;
}

const PROJECT_FIELDS = `
  id
  title
  desc
  color
  status
  dueAt
  areaId
  area {
    id
    name
    color
  }
`;

export const ProjectQuery = gql`
  query ProjectDetails($id: ID!) {
    project(id: $id) {
      ${PROJECT_FIELDS}
      done
      total
      tasks {
        id
        title
        dueAt
        completed
      }
    }
  }
`;

export const CreateProjectDocument = gql`
  mutation CreateProject(
    $title: String!
    $desc: String
    $color: String!
    $status: String
    $areaId: ID!
    $dueAt: String
  ) {
    createProject(
      title: $title
      desc: $desc
      color: $color
      status: $status
      areaId: $areaId
      dueAt: $dueAt
    ) {
      id
    }
  }
`;

export const UpdateProjectDocument = gql`
  mutation UpdateProject(
    $id: ID!
    $title: String!
    $desc: String
    $color: String!
    $status: String
    $areaId: ID!
    $dueAt: String
  ) {
    updateProject(
      id: $id
      title: $title
      desc: $desc
      color: $color
      status: $status
      areaId: $areaId
      dueAt: $dueAt
    ) {
      id
      title
      desc
      color
      status
      dueAt
      areaId
    }
  }
`;

export type ProjectMutationVars = {
  id?: string;
  title: string;
  desc: string | null;
  color: string;
  status: string;
  areaId: string;
  dueAt: string | null;
};
