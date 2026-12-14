import React from "react";
import { UpdatesAppliedScreenView } from "./UpdatesAppliedScreenView";
import {
  useUpdatesAppliedScreenViewModel,
  type UpdatesAppliedScreenProps,
} from "./useUpdatesAppliedScreenViewModel";

export function UpdatesAppliedScreen(props: UpdatesAppliedScreenProps) {
  return <UpdatesAppliedScreenView {...useUpdatesAppliedScreenViewModel(props)} />;
}
