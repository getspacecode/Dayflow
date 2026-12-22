import { gql } from "urql";

export interface HabitCheckin {
  id: string;
  date: string;
  createdAt?: string | null;
}

export interface HabitArea {
  id: string;
  name: string;
  color: string;
}

export interface Habit {
  id: string;
  title: string;
  icon: string | null;
  frequency: "daily" | "weekly";
  targetDays: number[];
  reminderTime: string | null;
  areaId: string | null;
  area: HabitArea | null;
  checkins: HabitCheckin[];
  createdAt: string;
}

export interface HabitMutationVars {
  title: string;
  icon: string | null;
  frequency: "daily" | "weekly";
  targetDays: number[];
  reminderTime: string | null;
  areaId: string | null;
}

export interface HabitMutationData {
  createHabit?: Habit;
  updateHabit?: Habit;
}

export const HABIT_FIELDS = gql`
  fragment HabitFields on Habit {
    id
    title
    icon
    frequency
    targetDays
    reminderTime
    areaId
    area {
      id
      name
      color
    }
    checkins {
      id
      date
      createdAt
    }
    createdAt
  }
`;

export const HabitsQuery = gql`
  ${HABIT_FIELDS}
  query Habits {
    habits {
      ...HabitFields
    }
  }
`;

export const HabitQuery = gql`
  ${HABIT_FIELDS}
  query Habit($id: ID!) {
    habit(id: $id) {
      ...HabitFields
    }
  }
`;

export const CreateHabitDocument = gql`
  ${HABIT_FIELDS}
  mutation CreateHabit(
    $title: String!
    $icon: String
    $frequency: String!
    $targetDays: [Int!]
    $reminderTime: String
    $areaId: ID
  ) {
    createHabit(
      title: $title
      icon: $icon
      frequency: $frequency
      targetDays: $targetDays
      reminderTime: $reminderTime
      areaId: $areaId
    ) {
      ...HabitFields
    }
  }
`;

export const UpdateHabitDocument = gql`
  ${HABIT_FIELDS}
  mutation UpdateHabit(
    $id: ID!
    $title: String
    $icon: String
    $frequency: String
    $targetDays: [Int]
    $reminderTime: String
    $areaId: ID
  ) {
    updateHabit(
      id: $id
      title: $title
      icon: $icon
      frequency: $frequency
      targetDays: $targetDays
      reminderTime: $reminderTime
      areaId: $areaId
    ) {
      ...HabitFields
    }
  }
`;

export const DeleteHabitDocument = gql`
  mutation DeleteHabit($id: ID!) {
    deleteHabit(id: $id)
  }
`;

export const ToggleHabitCheckinDocument = gql`
  ${HABIT_FIELDS}
  mutation ToggleHabitCheckin($id: ID!, $date: String!) {
    toggleHabitCheckin(id: $id, date: $date) {
      ...HabitFields
    }
  }
`;
