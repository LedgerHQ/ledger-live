import {
  assertKeyRingMember,
  commitKeyRingTree,
  isKeyRingError,
  selectKeyRingSession,
  type KeyRingMember,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { setFlow } from "~/renderer/actions/walletSync";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { useKeyRingClient } from "./useKeyRingClient";
import { useCallback, useEffect, useRef, useState } from "react";

type Props = {
  device: Device | null;
  member: KeyRingMember | null;
};

export function useRemoveMember({ device, member }: Props) {
  const dispatch = useDispatch();
  const sdk = useKeyRingClient();
  const session = useSelector(selectKeyRingSession);
  const [error, setError] = useState<Error | null>(null);

  const sdkRef = useRef(sdk);
  const deviceRef = useRef(device);
  const sessionRef = useRef(session);

  const [userDeviceInteraction, setUserDeviceInteraction] = useState(false);

  const onRetry = useCallback(
    () => dispatch(setFlow({ flow: Flow.ManageInstances, step: Step.DeviceActionInstance })),
    [dispatch],
  );

  const onResetFlow = useCallback(
    () => dispatch(setFlow({ flow: Flow.ManageInstances, step: Step.SynchronizedInstances })),
    [dispatch],
  );

  const transitionToNextScreen = useCallback(
    (trustchainResult: KeyRingTreeUpdate) => {
      dispatch(commitKeyRingTree(trustchainResult));
      dispatch(setFlow({ flow: Flow.ManageInstances, step: Step.InstanceSuccesfullyDeleted }));
    },
    [dispatch],
  );

  const removeMember = useCallback(
    async (member: KeyRingMember) => {
      try {
        if (!deviceRef.current) {
          throw new Error("Device not found");
        }
        assertKeyRingMember(sessionRef.current);
        const newTrustchain = await sdkRef.current.removeMember(sessionRef.current, {
          legacyDeviceId: deviceRef.current.deviceId,
          member,
          callbacks: {
            onStartRequestUserInteraction: () => setUserDeviceInteraction(true),
            onEndRequestUserInteraction: () => setUserDeviceInteraction(false),
          },
        });

        transitionToNextScreen(newTrustchain);
      } catch (error) {
        if (error instanceof Error) setError(error);
        if (isKeyRingError(error, "not-allowed")) {
          dispatch(setFlow({ flow: Flow.ManageInstances, step: Step.UnsecuredLedger }));
        }
      }
    },
    [dispatch, transitionToNextScreen],
  );

  useEffect(() => {
    if (!deviceRef.current) {
      onRetry();
    }
    if (!member) {
      onResetFlow();
    } else {
      removeMember(member);
    }
  }, [member, onResetFlow, onRetry, removeMember]);

  return {
    error,
    onRetry,
    userDeviceInteraction,
  };
}
