import { useCallback } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "@shared/i18n";
import type { AddressMismatchProps } from "./AddressMismatch.types";
import type { AddressMismatchViewProps } from "./AddressMismatchView.types";
import { RECEIVE_PAGES, receiveEventProps } from "../../tracking";

export function useAddressMismatchViewModel({
  onContactSupport,
  onClose,
  tracking,
}: AddressMismatchProps): AddressMismatchViewProps {
  const { t } = useTranslation();

  const trackAndContactSupport = useCallback(
    function trackAndContactSupport() {
      track("button_clicked", {
        button: "Contact Ledger Support",
        ...receiveEventProps(RECEIVE_PAGES.verifyAddress, tracking),
      });
      onContactSupport();
    },
    [onContactSupport, tracking],
  );

  const trackAndClose = useCallback(
    function trackAndClose() {
      track("button_clicked", {
        button: "Close",
        ...receiveEventProps(RECEIVE_PAGES.verifyAddress, tracking),
      });
      onClose();
    },
    [onClose, tracking],
  );

  return {
    title: t("receiveAddress.addressMismatch.title"),
    description: t("receiveAddress.addressMismatch.description"),
    contactSupportLabel: t("receiveAddress.addressMismatch.contactSupportCta"),
    closeLabel: t("receiveAddress.addressMismatch.closeCta"),
    onContactSupport: trackAndContactSupport,
    onClose: trackAndClose,
  };
}
