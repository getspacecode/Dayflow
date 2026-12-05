import { useQuery, useMutation } from "urql";
import type { CombinedError } from "urql";

export function useGqlQuery<TData = any>(
  query: string,
  variables?: Record<string, any>,
  options?: {
    requestPolicy?: "cache-first" | "network-only" | "cache-and-network";
  },
) {
  const [result, reexecute] = useQuery({
    query,
    variables,
    requestPolicy: options?.requestPolicy ?? "cache-first",
  }) as unknown as [
    { data: TData | undefined; fetching: boolean; error?: CombinedError },
    (opts?: { requestPolicy?: string }) => void,
  ];

  return {
    data: result.data,
    fetching: result.fetching,
    error: result.error,
    refetch: (policy?: "cache-first" | "network-only" | "cache-and-network") =>
      reexecute({ requestPolicy: policy ?? "network-only" }),
  };
}

export function useGqlMutation<TData = any>(mutation: string) {
  const [result, executeMutation] = useMutation(mutation) as any;

  const mutate = async (variables: Record<string, any>): Promise<TData> => {
    const res = await executeMutation(variables);
    if (res.error) throw new GqlError(res.error);
    if (!res.data) throw new Error("GraphQL mutation returned no data");
    return res.data as TData;
  };

  return {
    mutate,
    isLoading: result.fetching as boolean,
    error: result.error as CombinedError | undefined,
  };
}

export class GqlError extends Error {
  public readonly graphQLErrors: CombinedError["graphQLErrors"];
  public readonly networkError: CombinedError["networkError"];

  constructor(combined: CombinedError) {
    super(combined.message);
    this.name = "GqlError";
    this.graphQLErrors = combined.graphQLErrors;
    this.networkError = combined.networkError;
  }

  get validationMessage(): string | null {
    return this.graphQLErrors[0]?.message ?? null;
  }
}
