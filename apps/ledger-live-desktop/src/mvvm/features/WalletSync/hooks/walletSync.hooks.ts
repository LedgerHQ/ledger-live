import { track } from "@shared/analytics";
import { classifyKeyRingError, resetKeyRingState } from "@features/platform-key-ring";
import { useDispatch } from "LLD/hooks/redux";
import { setFlow } from "~/renderer/actions/walletSync";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { useRestoreTrustchain } from "./useRestoreTrustchain";
import { useKeyRingClient } from "./useKeyRingClient";
import { ledgerSyncErrorForDisplay } from "../ledgerSyncErrorForDisplay";

export const useLifeCycle = () => {
  const dispatch = useDispatch();
  const sdk = useKeyRingClient();

  const { refetch: restoreTrustchain } = useRestoreTrustchain();

  function reset() {
    dispatch(resetKeyRingState());
    track("ledgersync_deactivated");
    dispatch(setFlow({ flow: Flow.Activation, step: Step.CreateOrSynchronize }));
    sdk.invalidateAuth();
  }

  function handleError(error: Error) {
    console.error("GetMember :" + ledgerSyncErrorForDisplay(error));

    switch (classifyKeyRingError(error)) {
      case "member-removed":
      case "not-allowed":
      case "tree-not-found":
        reset();
        break;
      case "outdated":
        restoreTrustchain();
        break;
    }
  }

  return {
    handleError,
  };
};
