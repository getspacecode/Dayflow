import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import type { UseQueryExecute } from "urql";

export function useFocusRefresh(reexecute: UseQueryExecute) {
  const mounted = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (mounted.current) {
        reexecute({ requestPolicy: "network-only" });
      }
      mounted.current = true;
    }, [reexecute]),
  );
}
