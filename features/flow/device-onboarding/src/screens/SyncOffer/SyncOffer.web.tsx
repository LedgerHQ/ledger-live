import React from "react";
import { ScreenFadeIn } from "../../components/ScreenFadeIn/ScreenFadeIn";
import type { SyncOfferWebScreenProps } from "./types";
import { SyncOfferView } from "./SyncOfferView";
import { useSyncOfferScreenViewModel } from "./useSyncOfferScreenViewModel";

const learnMoreIsNotOffered = () => undefined;

export function SyncOfferScreen(props: SyncOfferWebScreenProps) {
  const viewProps = useSyncOfferScreenViewModel({ ...props, onLearnMore: learnMoreIsNotOffered });

  return (
    <ScreenFadeIn>
      <SyncOfferView {...viewProps} />
    </ScreenFadeIn>
  );
}
