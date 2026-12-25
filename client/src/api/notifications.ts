import { gql } from "urql";

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string | null;
}

export const NotificationsQuery = gql`
  query Notifications {
    notifications {
      id
      type
      title
      body
      readAt
      createdAt
    }
  }
`;

export const MarkNotificationReadDocument = gql`
  mutation MarkNotificationRead($id: ID!) {
    markNotificationRead(id: $id) {
      id
      readAt
    }
  }
`;

export const MarkAllNotificationsReadDocument = gql`
  mutation MarkAllNotificationsRead {
    markAllNotificationsRead
  }
`;

export const DeleteNotificationDocument = gql`
  mutation DeleteNotification($id: ID!) {
    deleteNotification(id: $id)
  }
`;
