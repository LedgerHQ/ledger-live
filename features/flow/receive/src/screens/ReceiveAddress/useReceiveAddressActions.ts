import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { CryptoOrTokenCurrencyId } from "@domain/entity-currency";
import type { AccountUUID } from "@domain/entity-account";
import type { ReceiveAddressCopy } from "../../copy/useReceiveAddressCopy";
import type { UseVerifyAddressExecutorViewModelParams } from "../../hooks/useVerifyAddressExecutorViewModel";
import { useVerifyAddressFlow } from "../../hooks/useVerifyAddressFlow";
import { canVerifyOnDevice } from "../../logic/canVerifyOnDevice";
import type { ReceiveAddressOption } from "../../logic/toReceiveAddressOptions";
import { markReceiveVerifyHintSeen, selectHasSeenReceiveVerifyHint } from "../../state";
import type { ReceiveFamilyConfig, VerifyAddressOutcome } from "../../types";
import type { ReceiveTracking } from "../../tracking";
import type { ReceiveAddressActionsView } from "./ReceiveAddressView.types";

const COPIED_FEEDBACK_MS = 3000;

type Params = Readonly<{
  accountUUID: AccountUUID;
  assetId: CryptoOrTokenCurrencyId;
  /** Absent until the address is shown. */
  selected: ReceiveAddressOption | undefined;
  /** Absent until the family's config is known: Verify stays disabled meanwhile. */
  familyConfig: ReceiveFamilyConfig | undefined;
  copy: ReceiveAddressCopy;
  hasVerifyExecutor: boolean;
  tracking: ReceiveTracking;
  onCopyAddress?: (address: string) => Promise<boolean>;
  onShareAddress?: (address: string, cardImageUrl?: string) => void;
}>;

export type ReceiveAddressActions = Readonly<{
  actions: ReceiveAddressActionsView;
  /** The user approved the address shown on the device. */
  isVerified: boolean;
  /** How many times the screen came back from the device verification: each is a new page view. */
  verificationExits: number;
  /** The device verification to mount, while one runs. */
  verification: UseVerifyAddressExecutorViewModelParams | undefined;
}>;

/**
 * Copy, Share and Verify for the address shown. Verify is disabled when the device cannot show
 * that address, and invites the user once with a hint, until they verify or dismiss it.
 */
export function useReceiveAddressActions({
  accountUUID,
  assetId,
  selected,
  familyConfig,
  copy,
  hasVerifyExecutor,
  tracking,
  onCopyAddress,
  onShareAddress,
}: Params): ReceiveAddressActions {
  const dispatch = useDispatch();
  const hasSeenVerifyHint = useSelector(selectHasSeenReceiveVerifyHint);
  const verifyFlow = useVerifyAddressFlow();
  // An object, not the address: copying the same address again must restart the feedback.
  const [copied, setCopied] = useState<Readonly<{ address: string }>>();
  const [copyButtonPresses, setCopyButtonPresses] = useState(0);
  const [verifiedAddress, setVerifiedAddress] = useState<string>();
  const [verificationExits, setVerificationExits] = useState(0);

  const address = selected?.address;
  const verification = selected?.verification;
  const canVerify = familyConfig !== undefined && canVerifyOnDevice(verification);
  const hasCopied = address !== undefined && copied?.address === address;

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(undefined), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timeout);
  }, [copied]);

  const copyAddress = useCallback(async () => {
    if (!address || !onCopyAddress) return;
    tracking.trackButton("copy address");
    if (await onCopyAddress(address)) setCopied({ address });
  }, [address, onCopyAddress, tracking]);

  const copyFromButton = useCallback(async () => {
    setCopyButtonPresses(presses => presses + 1);
    await copyAddress();
  }, [copyAddress]);

  const shareAddress = useCallback(
    (cardImageUrl?: string) => {
      if (!address || !onShareAddress) return;
      tracking.trackButton("share address");
      onShareAddress(address, cardImageUrl);
    },
    [address, onShareAddress, tracking],
  );

  const verifyAddress = useCallback(() => {
    if (!familyConfig || !canVerifyOnDevice(verification)) return;
    tracking.trackButton("verify address");
    dispatch(markReceiveVerifyHintSeen());
    verifyFlow.start({ accountUUID, assetId, verification, source: tracking.context.source });
  }, [familyConfig, verification, dispatch, verifyFlow, accountUUID, assetId, tracking]);

  const dismissVerifyHint = useCallback(() => {
    tracking.trackButton("dismiss verify popover");
    dispatch(markReceiveVerifyHintSeen());
  }, [dispatch, tracking]);

  const isShown = address !== undefined;
  const onVerifyExit = verifyFlow.onExit;
  const verifiedSelection = verifyFlow.selection;
  const exitVerification = useCallback(
    (outcome: VerifyAddressOutcome) => {
      const verified = verifiedSelection?.verification;
      // Shown on the device is not verified: only the user's approval there is.
      if (outcome === "verified" && canVerifyOnDevice(verified))
        setVerifiedAddress(verified.address);
      setVerificationExits(exits => exits + 1);
      onVerifyExit(outcome);
    },
    [onVerifyExit, verifiedSelection],
  );

  return {
    isVerified: canVerify && verification.address === verifiedAddress,
    verificationExits,
    actions: {
      disabled: !isShown,
      copy: onCopyAddress
        ? {
            label: hasCopied ? copy.copiedLabel : copy.copyLabel,
            hasCopied,
            onPress: copyFromButton,
            onPressCode: copyAddress,
            buttonPresses: copyButtonPresses,
          }
        : undefined,
      share: onShareAddress ? { label: copy.shareLabel, onPress: shareAddress } : undefined,
      verify: hasVerifyExecutor
        ? { label: copy.verifyLabel, disabled: !canVerify, onPress: verifyAddress }
        : undefined,
      verifyHint:
        hasVerifyExecutor && isShown && canVerify && !hasSeenVerifyHint && !verifyFlow.active
          ? {
              message: copy.verifyHintMessage,
              gotItLabel: copy.verifyHintGotIt,
              onGotIt: dismissVerifyHint,
            }
          : undefined,
    },
    verification:
      verifyFlow.selection === null
        ? undefined
        : {
            selection: verifyFlow.selection,
            onExit: exitVerification,
            unsupportedDeviceModelIds: familyConfig?.unsupportedDeviceModelIds,
          },
  };
}
