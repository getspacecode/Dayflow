import { gql } from "urql";
import { Project } from "./project";

export interface Reminder {
  id: string;
  title: string;
  note?: string | null;
  remindAt: string;
  repeat: string;
  completed: boolean;
  completedAt?: string | null;
  projectId?: string | null;
  project?: Project | null;
  createdAt?: string | null;
}

const REMINDER_FIELDS = `
  id
  title
  note
  remindAt
  repeat
  completed
  completedAt
  projectId
  project {
    id
    title
    color
  }
  createdAt
`;

export const RemindersQuery = gql`
  query Reminders {
    reminders {
      ${REMINDER_FIELDS}
    }
  }
`;

export const ReminderQuery = gql`
  query Reminder($id: ID!) {
    reminder(id: $id) {
      ${REMINDER_FIELDS}
    }
  }
`;

export const CreateReminderDocument = gql`
  mutation CreateReminder(
    $title: String!
    $note: String
    $remindAt: String!
    $repeat: String
    $projectId: ID
  ) {
    createReminder(
      title: $title
      note: $note
      remindAt: $remindAt
      repeat: $repeat
      projectId: $projectId
    ) {
      ${REMINDER_FIELDS}
    }
  }
`;

export const UpdateReminderDocument = gql`
  mutation UpdateReminder(
    $id: ID!
    $title: String!
    $note: String
    $remindAt: String!
    $repeat: String
    $projectId: ID
  ) {
    updateReminder(
      id: $id
      title: $title
      note: $note
      remindAt: $remindAt
      repeat: $repeat
      projectId: $projectId
    ) {
      ${REMINDER_FIELDS}
    }
  }
`;

export const DeleteReminderDocument = gql`
  mutation DeleteReminder($id: ID!) {
    deleteReminder(id: $id)
  }
`;

export const CompleteReminderDocument = gql`
  mutation CompleteReminder($id: ID!) {
    completeReminder(id: $id) {
      ${REMINDER_FIELDS}
    }
  }
`;

export const SnoozeReminderDocument = gql`
  mutation SnoozeReminder($id: ID!, $until: String!) {
    snoozeReminder(id: $id, until: $until) {
      ${REMINDER_FIELDS}
    }
  }
`;

export type ReminderMutationVars = {
  id?: string;
  title: string;
  note: string | null;
  remindAt: string;
  repeat: string;
  projectId: string | null;
};

export type ReminderMutationData = {
  createReminder?: Reminder;
  updateReminder?: Reminder;
  completeReminder?: Reminder;
  snoozeReminder?: Reminder;
};
