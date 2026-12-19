import React from "react";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { RecoverNewSeedScreen } from "@features/flow-device-onboarding/web";
import type { UnseededFunnel } from "@features/flow-device-onboarding";
import { useRecoverNewSeedActions } from "../../hooks/useRecoverNewSeedActions";

type Props = Readonly<{
  funnel: UnseededFunnel | null;
  device: Device | null;
  wasReadOnlyAtEntry: boolean;
  suspendSheets: boolean;
  onContinue: () => void;
  onClose: () => void;
}>;

export function RecoverNewSeed({
  funnel,
  device,
  wasReadOnlyAtEntry,
  suspendSheets,
  onContinue,
  onClose,
}: Props) {
  const { showsDetail, openRecover, remindLater } = useRecoverNewSeedActions({
    funnel,
    device,
    wasReadOnlyAtEntry,
    onContinue,
  });

  return (
    <RecoverNewSeedScreen
      funnel={funnel}
      showsDetail={showsDetail}
      suspendSheets={suspendSheets}
      onSkip={onContinue}
      onRemindLater={remindLater}
      onOpenLiveApp={openRecover}
      onClose={onClose}
    />
  );
}
