import { gql } from "urql";

export type Tag = {
  id?: string;
  name: string;
  taskCount?: number;
};

export const TagsQuery = gql`
  query Tags {
    tags {
      id
      name
      taskCount
    }
  }
`;

export const CreateTagDocument = gql`
  mutation CreateTag($name: String!) {
    createTag(name: $name) {
      id
      name
      taskCount
    }
  }
`;

export const UpdateTagDocument = gql`
  mutation UpdateTag($id: ID!, $name: String!) {
    updateTag(id: $id, name: $name) {
      id
      name
      taskCount
    }
  }
`;

export const DeleteTagDocument = gql`
  mutation DeleteTag($id: ID!) {
    deleteTag(id: $id)
  }
`;
