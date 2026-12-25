import { gql } from "urql";

export interface NoteArea {
  id: string;
  name: string;
  color: string;
  icon: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  areaId: string | null;
  area: NoteArea | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

const NOTE_FIELDS = `
  id
  title
  content
  areaId
  area {
    id
    name
    color
    icon
  }
  createdAt
  updatedAt
`;

export const NotesQuery = gql`
  query Notes {
    notes {
      ${NOTE_FIELDS}
    }
  }
`;

export const NoteQuery = gql`
  query Note($id: ID!) {
    note(id: $id) {
      ${NOTE_FIELDS}
    }
  }
`;

export const NoteAreasQuery = gql`
  query NoteAreas {
    areas {
      id
      name
      color
      icon
    }
  }
`;

export const CreateNoteDocument = gql`
  mutation CreateNote($title: String!, $content: String, $areaId: ID) {
    createNote(title: $title, content: $content, areaId: $areaId) {
      ${NOTE_FIELDS}
    }
  }
`;

export const UpdateNoteDocument = gql`
  mutation UpdateNote(
    $id: ID!
    $title: String!
    $content: String
    $areaId: ID
  ) {
    updateNote(id: $id, title: $title, content: $content, areaId: $areaId) {
      ${NOTE_FIELDS}
    }
  }
`;

export const DeleteNoteDocument = gql`
  mutation DeleteNote($id: ID!) {
    deleteNote(id: $id)
  }
`;

export type NoteMutationData = {
  createNote?: Note;
  updateNote?: Note;
};

export type NoteMutationVars = {
  id?: string;
  title: string;
  content: string;
  areaId: string | null;
};
