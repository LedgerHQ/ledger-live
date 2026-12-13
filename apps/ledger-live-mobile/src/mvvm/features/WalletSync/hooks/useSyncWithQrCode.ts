import { classifyKeyRingError } from "@features/platform-key-ring";
import {
  useLedgerSyncPairingJoin,
  type LedgerSyncPairingJoinFailure,
} from "@features/platform-ledger-sync";
import { selectKeyRingTreeId, type KeyRingTreeId } from "@domain/entity-key-ring";
import { useSelector } from "~/context/hooks";
import { useNavigation } from "@react-navigation/native";
import { useWalletSyncTrackingFlow } from "./useLedgerSyncAnalytics";
import { Steps } from "../types/Activation";
import { NavigatorName, ScreenName } from "~/const";
import { useInstanceName } from "./useInstanceName";
import { useKeyRingClient } from "./useKeyRingClient";
import { useCurrentStep } from "./useCurrentStep";

function resolveSyncErrorStep(
  { outcome, error }: LedgerSyncPairingJoinFailure,
  treeId: KeyRingTreeId | null,
): Steps | undefined {
  switch (outcome) {
    case "invalid-code":
    case "retry-qr":
      return Steps.SyncError;
    case "unbacked":
      return Steps.UnbackedError;
    case "already-member":
      return (error as Error)?.message === (treeId ?? undefined)
        ? Steps.AlreadyBacked
        : Steps.BackedWithDifferentSeeds;
  }
  switch (classifyKeyRingError(error)) {
    case "pairing-outdated-qr-code":
      return Steps.ScannedOldImportQrCode;
    case "pairing-invalid-qr-code":
      return Steps.ScannedInvalidQrCode;
    case "member-of-other-tree":
      return Steps.BackedWithDifferentSeeds;
    default:
      return undefined;
  }
}

export const useSyncWithQrCode = () => {
  const { setCurrentStep } = useCurrentStep();
  const instanceName = useInstanceName();
  const treeId = useSelector(selectKeyRingTreeId);
  const client = useKeyRingClient();
  const navigation = useNavigation();
  const trackingFlow = useWalletSyncTrackingFlow();

  const { digitsCount, input, setInput, start, sendDigits } = useLedgerSyncPairingJoin({
    client,
    memberName: instanceName,
    getActivatedEventProperties: () => ({ flow: trackingFlow }),
    onJoined: () =>
      navigation.navigate(NavigatorName.WalletSync, {
        screen: ScreenName.WalletSyncLoading,
        params: {
          created: false,
        },
      }),
    onFailure: failure => {
      const errorStep = resolveSyncErrorStep(failure, treeId);
      if (!errorStep) return false;
      setCurrentStep(errorStep);
      return true;
    },
  });

  return {
    nbDigits: digitsCount,
    input,
    handleStart: start,
    handleSendDigits: sendDigits,
    setInput,
  };
};
