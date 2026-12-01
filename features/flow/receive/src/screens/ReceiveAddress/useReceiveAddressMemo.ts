import { useCallback, useMemo, useRef, useState } from "react";
import type { ReceiveAddressCopy } from "../../copy/useReceiveAddressCopy";
import type { ReceiveAddressOption } from "../../logic/toReceiveAddressOptions";
import { RECEIVE_PAGES, type ReceiveTracking } from "../../tracking";
import { RECEIVE_URLS } from "../../urls";
import type { ReceiveMemoCardView, ReceiveMemoPanelView } from "./ReceiveAddressView.types";

type Params = Readonly<{
  /** Absent until the address is shown. */
  selected: ReceiveAddressOption | undefined;
  copy: ReceiveAddressCopy;
  onOpenUrl: (url: string) => void;
  tracking: ReceiveTracking;
}>;

export type ReceiveAddressMemo = Readonly<{
  memoCard: ReceiveMemoCardView | undefined;
  memoPanel: ReceiveMemoPanelView | undefined;
}>;

export function useReceiveAddressMemo({
  selected,
  copy,
  onOpenUrl,
  tracking,
}: Params): ReceiveAddressMemo {
  const [isOpen, setIsOpen] = useState(false);
  const hasMemo = !!selected?.memo;
  const isShown = hasMemo && isOpen;

  // The mobile sheet reports its close again once it unmounts: tracked once per opening.
  const isOpenRef = useRef(false);
  const open = useCallback(() => {
    tracking.trackButton("memo tag info");
    tracking.trackPage(RECEIVE_PAGES.needMemo);
    isOpenRef.current = true;
    setIsOpen(true);
  }, [tracking]);
  const close = useCallback(() => {
    if (isOpenRef.current) tracking.trackButton("close", RECEIVE_PAGES.needMemo);
    isOpenRef.current = false;
    setIsOpen(false);
  }, [tracking]);

  return useMemo(
    () => ({
      memoCard: hasMemo ? { title: copy.memoTitle, onPress: open } : undefined,
      memoPanel: isShown
        ? {
            title: copy.memoTitle,
            description: copy.memoDescription,
            gotItLabel: copy.memoGotIt,
            learnMore: {
              label: copy.learnMoreLabel,
              onPress: () => onOpenUrl(RECEIVE_URLS.memoTag),
            },
            onClose: close,
          }
        : undefined,
    }),
    [hasMemo, isShown, copy, open, close, onOpenUrl],
  );
}
