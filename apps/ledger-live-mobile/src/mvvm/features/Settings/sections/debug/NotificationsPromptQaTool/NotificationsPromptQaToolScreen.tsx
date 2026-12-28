import React from "react";
import { NotificationsPromptQaToolView } from "./NotificationsPromptQaToolView";
import { useNotificationsPromptQaToolViewModel } from "./useNotificationsPromptQaToolViewModel";

export function NotificationsPromptQaToolScreen() {
  return <NotificationsPromptQaToolView {...useNotificationsPromptQaToolViewModel()} />;
}
