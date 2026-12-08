import { useCallback, useEffect, useRef } from "react";
import { USD, type TrackUsdRates } from "@features/platform-agent-intent";
import { useCountervaluesPolling } from "@features/platform-market-countervalues";
import { useDispatch } from "~/context/hooks";
import { addExtraSessionTrackingPairs } from "~/reducers/countervaluesExtraSessionTracking";

const COUNTERVALUES_SETTINGS_DEBOUNCE_MS = 2000;

export function useTrackUsdRates(): TrackUsdRates {
  const dispatch = useDispatch();
  const { poll } = useCountervaluesPolling();
  const pollTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(pollTimer.current), []);

  return useCallback(
    currencies => {
      const startDate = new Date();
      dispatch(
        addExtraSessionTrackingPairs(currencies.map(from => ({ from, to: USD, startDate }))),
      );
      clearTimeout(pollTimer.current);
      pollTimer.current = setTimeout(poll, COUNTERVALUES_SETTINGS_DEBOUNCE_MS);
    },
    [dispatch, poll],
  );
}
