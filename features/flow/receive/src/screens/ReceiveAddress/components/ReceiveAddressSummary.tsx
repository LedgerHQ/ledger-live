import React from "react";
import { AddressSummary } from "./AddressSummary";
import { AddressSummarySkeleton } from "./AddressSummarySkeleton";
import type { ReceiveAddressViewProps } from "../ReceiveAddressView.types";

export function ReceiveAddressSummary({
  isLoading,
  address,
  copy,
}: Pick<ReceiveAddressViewProps, "isLoading" | "address"> & {
  copy: ReceiveAddressViewProps["actions"]["copy"];
}) {
  if (isLoading || !address) return <AddressSummarySkeleton />;
  return (
    <AddressSummary
      address={address}
      onCopy={copy?.onPressCode}
      onPressAddress={copy?.onPress}
      copyLabel={copy?.label}
      copyKey={copy?.buttonPresses}
    />
  );
}
