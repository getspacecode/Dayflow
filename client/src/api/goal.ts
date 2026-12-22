import { gql } from "urql";

export type GoalMeasureType = "number" | "percent" | "tasks_done";

export interface GoalArea {
  id: string;
  name: string;
  color: string;
}

export interface GoalProject {
  id: string;
  title: string;
  color: string;
}

export interface Goal {
  id: string;
  title: string;
  measureType: GoalMeasureType;
  targetValue: number;
  startValue: number;
  currentValue: number;
  unit: string | null;
  note: string | null;
  deadline: string | null;
  areaId: string | null;
  area: GoalArea | null;
  projectId: string | null;
  project: GoalProject | null;
  createdAt?: string | null;
}

export interface GoalMutationVars {
  title: string;
  measureType: GoalMeasureType;
  targetValue: number;
  startValue: number;
  unit: string | null;
  deadline: string | null;
  areaId: string | null;
  projectId: string | null;
}

export interface GoalMutationData {
  createGoal?: Goal;
  updateGoal?: Goal;
}

export const GOAL_FIELDS = gql`
  fragment GoalFields on Goal {
    id
    title
    measureType
    targetValue
    startValue
    currentValue
    unit
    note
    deadline
    areaId
    area {
      id
      name
      color
    }
    projectId
    project {
      id
      title
      color
    }
    createdAt
  }
`;

export const GoalsQuery = gql`
  ${GOAL_FIELDS}
  query Goals {
    goals {
      ...GoalFields
    }
  }
`;

export const GoalQuery = gql`
  ${GOAL_FIELDS}
  query Goal($id: ID!) {
    goal(id: $id) {
      ...GoalFields
    }
  }
`;

export const CreateGoalDocument = gql`
  ${GOAL_FIELDS}
  mutation CreateGoal(
    $title: String!
    $measureType: String
    $targetValue: Float!
    $startValue: Float
    $unit: String
    $deadline: String
    $areaId: ID
    $projectId: ID
  ) {
    createGoal(
      title: $title
      measureType: $measureType
      targetValue: $targetValue
      startValue: $startValue
      unit: $unit
      deadline: $deadline
      areaId: $areaId
      projectId: $projectId
    ) {
      ...GoalFields
    }
  }
`;

export const UpdateGoalDocument = gql`
  ${GOAL_FIELDS}
  mutation UpdateGoal(
    $id: ID!
    $title: String!
    $measureType: String
    $targetValue: Float
    $startValue: Float
    $unit: String
    $deadline: String
    $areaId: ID
    $projectId: ID
  ) {
    updateGoal(
      id: $id
      title: $title
      measureType: $measureType
      targetValue: $targetValue
      startValue: $startValue
      unit: $unit
      deadline: $deadline
      areaId: $areaId
      projectId: $projectId
    ) {
      ...GoalFields
    }
  }
`;

export const DeleteGoalDocument = gql`
  mutation DeleteGoal($id: ID!) {
    deleteGoal(id: $id)
  }
`;

export const UpdateGoalProgressDocument = gql`
  ${GOAL_FIELDS}
  mutation UpdateGoalProgress($id: ID!, $currentValue: Float!, $note: String) {
    updateGoalProgress(id: $id, currentValue: $currentValue, note: $note) {
      ...GoalFields
    }
  }
`;
