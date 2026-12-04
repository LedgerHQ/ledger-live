import React from "react";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import { SettingsRowField } from "./components/SettingsRowField/SettingsRowField";
import { SettingsRowDescription } from "./components/SettingsRowDescription/SettingsRowDescription";
import { SettingsRowTrailing } from "./components/SettingsRowTrailing/SettingsRowTrailing";
import type { SettingsRowViewProps } from "./SettingsRowView.types";

export function SettingsRowView({
  title,
  description,
  descriptionLink,
  tag,
  icon,
  trailing,
  field,
  density,
  disabled,
  testID,
  onPress,
  onTogglePress,
  toggleTestID,
}: SettingsRowViewProps) {
  const row = (
    <ListItem
      density={density}
      disabled={disabled}
      onPress={onPress ?? onTogglePress}
      testID={testID}
    >
      <ListItemLeading>
        {icon}
        <ListItemContent>
          <ListItemTitle>{title}</ListItemTitle>
          <SettingsRowDescription
            description={description}
            link={descriptionLink}
            disabled={disabled}
          />
          {tag ? (
            <Box lx={{ marginTop: "s4", alignSelf: "flex-start" }}>
              <Tag label={tag.label} appearance={tag.appearance} size="sm" />
            </Box>
          ) : null}
        </ListItemContent>
      </ListItemLeading>
      {trailing ? (
        <ListItemTrailing>
          <SettingsRowTrailing
            trailing={trailing}
            rowTitle={title}
            disabled={disabled}
            toggleTestID={toggleTestID}
            testID={testID}
          />
        </ListItemTrailing>
      ) : null}
    </ListItem>
  );
  if (!field) return row;
  return (
    <Box>
      {row}
      <SettingsRowField field={field} rowTitle={title} disabled={disabled} testID={testID} />
    </Box>
  );
}
