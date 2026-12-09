import React from "react";
import type { NetworkHelpPanelViewProps } from "./NetworkHelpPanelView.types";

export function NetworkHelpPanelView({ choose, testAmount }: NetworkHelpPanelViewProps) {
  return (
    <div className="flex flex-col gap-24 pb-24 body-1 text-base" data-testid="receive-network-help">
      <p>{choose}</p>
      <p>{testAmount}</p>
    </div>
  );
}
