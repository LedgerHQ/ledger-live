import React from "react";
import { ContentCardsToolView } from "./ContentCardsToolView";
import { useContentCardsToolViewModel } from "./useContentCardsToolViewModel";

export function ContentCardsToolScreen() {
  return <ContentCardsToolView {...useContentCardsToolViewModel()} />;
}
