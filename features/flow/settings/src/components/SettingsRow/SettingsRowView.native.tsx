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
  disabled,
  testID,
  onPress,
  toggleTestID,
}: SettingsRowViewProps) {
  return (
    <ListItem disabled={disabled} onPress={onPress} testID={testID}>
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
}
