import React from "react";
import { ScrollView } from "react-native";
import {
  Box,
  Button,
  Checkbox,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-rnative";
import { AddAccountHeader } from "./AddAccountHeader";
import type { AddAccountScanning as AddAccountScanningProps } from "./AddAccountView.types";

export function AddAccountScanning({
  title,
  foundText,
  rows,
  stopLabel,
  onStop,
}: AddAccountScanningProps) {
  return (
    <Box lx={{ flex: 1 }} testID="add-account-scanning">
      <AddAccountHeader title={title} notice={foundText} />
      <ScrollView style={{ flex: 1 }}>
        <Box lx={{ paddingHorizontal: "s16" }}>
          {rows.map(row => (
            <ListItem
              key={row.accountUUID}
              lx={{ marginHorizontal: "-s8" }}
              testID={`add-account-found-${row.accountUUID}`}
            >
              <ListItemLeading>
                <ListItemContent>
                  <ListItemTitle>{row.title}</ListItemTitle>
                  <ListItemDescription>{row.detail}</ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
              <ListItemTrailing>
                <Checkbox
                  checked
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                />
              </ListItemTrailing>
            </ListItem>
          ))}
        </Box>
      </ScrollView>
      <Box lx={{ padding: "s16" }}>
        <Button appearance="gray" size="lg" isFull onPress={onStop} testID="add-account-stop">
          {stopLabel}
        </Button>
      </Box>
    </Box>
  );
}
