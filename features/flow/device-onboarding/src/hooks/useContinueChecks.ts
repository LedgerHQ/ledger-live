import { useEffect, useRef } from "react";
import { checksSucceededState } from "../logic/unseededSetup";

/** Sends CONTINUE once per successful checks run, then re-arms when the run ends. */
export function useContinueChecks(
  unseeded: boolean,
  liveMachineState: string | null,
  send: (event: { type: "CONTINUE" }) => unknown,
) {
  const continuedChecks = useRef(false);

  useEffect(() => {
    if (!unseeded || liveMachineState !== checksSucceededState) {
      continuedChecks.current = false;
      return;
    }
    if (continuedChecks.current) return;
    continuedChecks.current = true;
    send({ type: "CONTINUE" });
  }, [liveMachineState, send, unseeded]);
}
