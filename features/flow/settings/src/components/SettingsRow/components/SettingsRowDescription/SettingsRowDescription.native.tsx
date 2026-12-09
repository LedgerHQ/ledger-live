import React from "react";
import { ListItemDescription } from "@ledgerhq/lumen-ui-rnative";
import type { SettingsRowDescriptionProps } from "./SettingsRowDescription.types";

export function SettingsRowDescription({ description }: SettingsRowDescriptionProps) {
  if (!description) return null;
  // The Lumen list item has a fixed height: past two lines the description is clipped.
  return <ListItemDescription numberOfLines={2}>{description}</ListItemDescription>;
}
