import React from "react";
import type { SyncOfferScreenProps } from "./types";
import { SyncOfferView } from "./SyncOfferView";
import { useSyncOfferScreenViewModel } from "./useSyncOfferScreenViewModel";

export function SyncOfferScreen(props: SyncOfferScreenProps) {
  return <SyncOfferView {...useSyncOfferScreenViewModel(props)} />;
}
