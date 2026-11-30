import React, { useCallback } from "react";
import { Linking } from "react-native";
import { AddressMismatch, type VerifyAddressTracking } from "@features/flow-receive";
import { urls } from "~/utils/urls";
import { useLocalizedUrl } from "LLM/hooks/useLocalizedUrls";

export function VerifyAddressMismatchScreen({
  onClose,
  tracking,
}: Readonly<{ onClose: () => void; tracking: VerifyAddressTracking }>) {
  const contactSupportUrl = useLocalizedUrl(urls.contact);
  const openSupport = useCallback(() => {
    Linking.openURL(contactSupportUrl);
  }, [contactSupportUrl]);

  return <AddressMismatch onContactSupport={openSupport} onClose={onClose} tracking={tracking} />;
}
