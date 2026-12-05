import { useMutation, useQuery } from "urql";

const AREA_FIELDS = `
  id
  name
  color
  icon
  createdAt
  updatedAt
`;

const CREATE_AREA = `
  mutation CreateArea($name: String!, $color: String!, $icon: String!) {
    createArea(name: $name, color: $color, icon: $icon) {
      ${AREA_FIELDS}
    }
  }
`;
const LIST_AREAS = `
  query ListAreas {
    areas {
      ${AREA_FIELDS}
    }
  }
`;

export interface Area {
  id: string;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAreaInput {
  name: string;
  color: string;
  icon: string;
}

interface CreateAreaData {
  createArea: Area;
}

export const areaApi = {
  useList: () => {
    const [result, refetch] = useQuery<{ areas: Area[] }>({
      query: LIST_AREAS,
      requestPolicy: "cache-and-network",
    });

    return {
      areas: result.data?.areas ?? [],
      isLoading: result.fetching,
      error: result.error,
      refetch: () => refetch({ requestPolicy: "network-only" }),
    };
  },
  useCreate: () => {
    const [result, executeMutation] = useMutation<
      CreateAreaData,
      CreateAreaInput
    >(CREATE_AREA);

    const create = async (input: CreateAreaInput): Promise<Area> => {
      const res = await executeMutation(input);
      if (res.error) {
        throw new Error(res.error.message);
      }
      if (!res.data?.createArea) {
        throw new Error("No data returned from createArea");
      }
      return res.data.createArea;
    };

    return {
      create,
      isLoading: result.fetching,
      error: result.error,
    };
  },
};
