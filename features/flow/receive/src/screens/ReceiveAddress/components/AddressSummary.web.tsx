import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import { AnimatedQrCode } from "@shared/ui-animated-qr-code/web";
import type { AddressSummaryProps } from "./AddressSummary.types";

const QR_SIZE = 160;
const QR_CENTER_ICON_SIZE = 40;

export function AddressSummary({
  address,
  onCopy,
  onPressAddress,
  copyLabel,
  copyKey,
}: AddressSummaryProps) {
  const { start, middle, end } = address.parts;
  const { assetIcon } = address;

  return (
    <div className="flex flex-col items-center gap-16" data-testid="receive-address-summary">
      {address.label ? <span className="body-2-semi-bold text-base">{address.label}</span> : null}
      <div className="flex size-192 items-center justify-center rounded-2xl bg-white [box-shadow:0_0_6px_rgba(0,0,0,0.1),0_0_6px_rgba(0,0,0,0.1)] dark:[box-shadow:none]">
        <AnimatedQrCode
          value={address.value}
          size={QR_SIZE}
          animation="ripple"
          onPress={onCopy}
          accessibilityLabel={copyLabel}
          triggerKey={copyKey}
          testID="receive-address-qr-code"
          centerContent={
            assetIcon ? (
              // The card is white in both themes: the network badge border stays light too.
              <div className="flex [--border-base-inverted:var(--color-light-grey-050)]">
                <CryptoIcon
                  ledgerId={assetIcon.ledgerId}
                  ticker={assetIcon.ticker}
                  network={assetIcon.network}
                  size={QR_CENTER_ICON_SIZE}
                  shape="circle"
                />
              </div>
            ) : undefined
          }
        />
      </div>
      <button
        type="button"
        className={
          onPressAddress
            ? "w-256 cursor-pointer break-all text-center body-2 text-muted transition-opacity active:opacity-70"
            : "w-256 break-all text-center body-2 text-muted"
        }
        data-testid="receive-address-text"
        onClick={onPressAddress}
      >
        <span className="text-base">{start}</span>
        {middle}
        <span className="text-base">{end}</span>
      </button>
    </div>
  );
}
