import React from "react";
import type { ReceiveAddressProps } from "./ReceiveAddress.types";
import { ReceiveAddressView } from "./ReceiveAddressView";
import { useReceiveAddressViewModel } from "./useReceiveAddressViewModel";

function ReceiveAddressForTarget(props: ReceiveAddressProps) {
  const { verification, ...viewProps } = useReceiveAddressViewModel(props);
  const { VerifyAddressExecutor } = props;

  return (
    <>
      <ReceiveAddressView {...viewProps} />
      {VerifyAddressExecutor && verification ? <VerifyAddressExecutor {...verification} /> : null}
    </>
  );
}

/** The receive address screen: a dialog on desktop, a screen on mobile. */
export function ReceiveAddress(props: ReceiveAddressProps) {
  return <ReceiveAddressForTarget key={`${props.accountUUID}:${props.assetId}`} {...props} />;
}
