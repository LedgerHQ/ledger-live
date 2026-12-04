import { useCallback } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "@shared/i18n";
import type { AddressDisplayedProps } from "./AddressDisplayed.types";
import type { AddressDisplayedViewProps } from "./AddressDisplayedView.types";
import { RECEIVE_PAGES, receiveEventProps } from "../../tracking";

export function useAddressDisplayedViewModel({
  onGotIt,
  tracking,
}: AddressDisplayedProps): AddressDisplayedViewProps {
  const { t } = useTranslation();

  const trackAndGoBack = useCallback(
    function trackAndGoBack() {
      track("button_clicked", {
        button: "Got it",
        ...receiveEventProps(RECEIVE_PAGES.verifyAddress, tracking),
      });
      onGotIt();
    },
    [onGotIt, tracking],
  );

  return {
    title: t("receiveAddress.addressDisplayed.title"),
    description: t("receiveAddress.addressDisplayed.description"),
    gotItLabel: t("receiveAddress.addressDisplayed.gotItCta"),
    onGotIt: trackAndGoBack,
  };
}
