import { useMemo } from "react";
import type { ReceiveAddressCopy } from "../../copy/useReceiveAddressCopy";
import { canVerifyOnDevice } from "../../logic/canVerifyOnDevice";
import type { ReceiveAddressOption } from "../../logic/toReceiveAddressOptions";
import { toReceiveNotices } from "../../logic/toReceiveNotices";
import type { ReceiveTracking } from "../../tracking";
import type { ReceiveFamilyConfig } from "../../types";
import type { ReceiveNoticeView } from "./ReceiveAddressView.types";

type Params = Readonly<{
  familyConfig: ReceiveFamilyConfig | undefined;
  selected: ReceiveAddressOption | undefined;
  copy: ReceiveAddressCopy;
  onOpenUrl: (url: string) => void;
  onResolveGate?: (refreshGate: () => void) => void;
  refreshGate: () => void;
  tracking: ReceiveTracking;
}>;

export function useReceiveAddressNotices({
  familyConfig,
  selected,
  copy,
  onOpenUrl,
  onResolveGate,
  refreshGate,
  tracking,
}: Params): readonly ReceiveNoticeView[] {
  const familyNotices = familyConfig?.notices;

  return useMemo(
    () =>
      selected
        ? toReceiveNotices({
            familyNotices: familyNotices ?? [],
            canVerifyOnDevice: canVerifyOnDevice(selected.verification),
          }).map(({ id, tone, learnMoreUrl, gateAction }) => ({
            id,
            tone,
            text: copy.noticeTexts[id],
            action:
              gateAction && onResolveGate
                ? {
                    label: copy.gateActionLabels[gateAction],
                    onPress: () => {
                      tracking.trackButton("activate asset");
                      onResolveGate(refreshGate);
                    },
                  }
                : undefined,
            learnMore: learnMoreUrl
              ? { label: copy.learnMoreLabel, onPress: () => onOpenUrl(learnMoreUrl) }
              : undefined,
          }))
        : [],
    [selected, familyNotices, copy, onOpenUrl, onResolveGate, refreshGate, tracking],
  );
}
