import { useCallback } from "react";
import { USD, type TrackUsdRates } from "@features/platform-agent-intent";
import { useDispatch } from "~/context/hooks";
import { addExtraSessionTrackingPairs } from "~/reducers/countervaluesExtraSessionTracking";

export function useTrackUsdRates(): TrackUsdRates {
  const dispatch = useDispatch();

  return useCallback(
    currencies => {
      const startDate = new Date();
      dispatch(
        addExtraSessionTrackingPairs(currencies.map(from => ({ from, to: USD, startDate }))),
      );
    },
    [dispatch],
  );
}
