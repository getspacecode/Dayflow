import { gql } from "urql";
import { Area } from "./area";
import { Project } from "./project";

export interface EventAttendee {
  id?: string;
  name: string;
}

export interface Event {
  id: string;
  title: string;
  note?: string | null;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  location?: string | null;
  reminder?: number | null;
  repeat?: string | null;
  notificationId?: string | null;
  projectId?: string | null;
  project?: Project | null;
  areaId?: string | null;
  area?: Area | null;
  attendees: EventAttendee[];
}

export const EventsQuery = gql`
  query Events {
    events {
      id
      title
      note
      date
      startTime
      endTime
      allDay
      location
      reminder
      repeat
      notificationId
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
      attendees {
        id
        name
      }
    }
  }
`;

export const EventQuery = gql`
  query Event($id: ID!) {
    event(id: $id) {
      id
      title
      note
      date
      startTime
      endTime
      allDay
      location
      reminder
      repeat
      notificationId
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
      attendees {
        id
        name
      }
    }
  }
`;

const EVENT_MUTATION_FIELDS = `
  id
  title
  note
  date
  startTime
  endTime
  allDay
  location
  reminder
  repeat
  notificationId
  projectId
  areaId
  attendees {
    id
    name
  }
`;

export const CreateEventDocument = gql`
  mutation CreateEvent(
    $title: String!
    $note: String
    $date: String!
    $startTime: String!
    $endTime: String!
    $allDay: Boolean
    $location: String
    $reminder: Int
    $repeat: String
    $attendees: [String!]
    $projectId: ID
    $areaId: ID
  ) {
    createEvent(
      title: $title
      note: $note
      date: $date
      startTime: $startTime
      endTime: $endTime
      allDay: $allDay
      location: $location
      reminder: $reminder
      repeat: $repeat
      attendees: $attendees
      projectId: $projectId
      areaId: $areaId
    ) {
      ${EVENT_MUTATION_FIELDS}
    }
  }
`;

export const UpdateEventDocument = gql`
  mutation UpdateEvent(
    $id: ID!
    $title: String!
    $note: String
    $date: String!
    $startTime: String!
    $endTime: String!
    $allDay: Boolean
    $location: String
    $reminder: Int
    $repeat: String
    $attendees: [String!]
    $projectId: ID
    $areaId: ID
  ) {
    updateEvent(
      id: $id
      title: $title
      note: $note
      date: $date
      startTime: $startTime
      endTime: $endTime
      allDay: $allDay
      location: $location
      reminder: $reminder
      repeat: $repeat
      attendees: $attendees
      projectId: $projectId
      areaId: $areaId
    ) {
      ${EVENT_MUTATION_FIELDS}
    }
  }
`;

export const DeleteEventDocument = gql`
  mutation DeleteEvent($id: ID!) {
    deleteEvent(id: $id)
  }
`;

export type EventMutationData = {
  createEvent?: Event;
  updateEvent?: Event;
};

export type EventMutationVars = {
  id?: string;
  title: string;
  note: string | null;
  date: string;
  startTime: string;
  endTime: string;
  allDay: boolean;
  location: string | null;
  reminder: number | null;
  repeat: string;
  attendees: string[];
  projectId: string | null;
  areaId: string | null;
};
