import { useEffect, useRef } from "react";
import { getSponsoredSendEvents, getSponsoredSendTrackingProperties } from "./tracking";
import type { SponsoredSendEvent, SponsoredSendTrackingInput } from "./types";

type UseSponsoredSendFunnelTrackingParams = SponsoredSendTrackingInput &
  Readonly<{
    flowSessionId: string;
    /** The app's send-flow properties, merged into every event. */
    properties: Readonly<Record<string, unknown>>;
    track: (event: SponsoredSendEvent, properties: Readonly<Record<string, unknown>>) => unknown;
  }>;

/** Tracks each funnel step once, from the orchestration's state rather than from a screen. */
export function useSponsoredSendFunnelTracking({
  state,
  provider,
  feeOption,
  feeOptionOrigin,
  fiatCurrency,
  flowSessionId,
  properties,
  track,
}: UseSponsoredSendFunnelTrackingParams): void {
  // Only a state change can emit: other inputs re-run the effect with prev === state.
  const prevStateRef = useRef(state);
  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = state;
    for (const event of getSponsoredSendEvents(prev, state)) {
      track(event, {
        ...properties,
        flow_session_id: flowSessionId,
        ...getSponsoredSendTrackingProperties(event, {
          state,
          provider,
          feeOption,
          feeOptionOrigin,
          fiatCurrency,
        }),
      });
    }
  }, [state, provider, feeOption, feeOptionOrigin, fiatCurrency, flowSessionId, properties, track]);
}
