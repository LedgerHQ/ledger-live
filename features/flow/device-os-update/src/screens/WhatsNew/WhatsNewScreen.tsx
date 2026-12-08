import React from "react";
import { WhatsNewScreenView } from "./WhatsNewScreenView";
import { useWhatsNewScreenViewModel, type WhatsNewScreenProps } from "./useWhatsNewScreenViewModel";

export function WhatsNewScreen(props: WhatsNewScreenProps) {
  return <WhatsNewScreenView {...useWhatsNewScreenViewModel(props)} />;
}
