import React from "react";
import type { SyncOfferWebScreenProps } from "./types";
import { SyncOfferView } from "./SyncOfferView";
import { useSyncOfferScreenViewModel } from "./useSyncOfferScreenViewModel";

const learnMoreIsNotOffered = () => undefined;
const noContinue = () => undefined;

export function SyncOfferScreen(props: SyncOfferWebScreenProps) {
  return (
    <SyncOfferView
      {...useSyncOfferScreenViewModel({
        ...props,
        phase: "offer",
        onLearnMore: learnMoreIsNotOffered,
        onContinue: noContinue,
      })}
    />
  );
}
