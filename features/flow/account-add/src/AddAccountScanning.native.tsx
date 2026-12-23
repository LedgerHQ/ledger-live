import React from "react";
import { ScrollView } from "react-native";
import { Box, Button, Checkbox, ListItem, ListItemTrailing } from "@ledgerhq/lumen-ui-rnative";
import { AddAccountHeader } from "./AddAccountHeader";
import { ADD_ACCOUNT_CARD, AddAccountAmounts, AddAccountSummary } from "./AddAccountRowContent";
import { AddAccountSectionTitle } from "./AddAccountSectionTitle";
import type { AddAccountScanning as AddAccountScanningProps } from "./AddAccountView.types";

export function AddAccountScanning({
  title,
  sections,
  networkIcon,
  stopLabel,
  onStop,
}: AddAccountScanningProps) {
  return (
    <Box lx={{ flex: 1 }} testID="add-account-scanning">
      <AddAccountHeader title={title} />
      <ScrollView style={{ flex: 1 }}>
        <Box lx={{ paddingHorizontal: "s16", paddingTop: "s8", gap: "s12" }}>
          {sections.map(section => (
            <React.Fragment key={section.title}>
              <AddAccountSectionTitle title={section.title} />
              {section.rows.map(row => (
                <ListItem
                  key={row.accountUUID}
                  lx={ADD_ACCOUNT_CARD}
                  testID={`add-account-found-${row.accountUUID}`}
                >
                  <AddAccountSummary row={row} networkIcon={networkIcon} />
                  <ListItemTrailing lx={{ flexDirection: "row", gap: "s12" }}>
                    <AddAccountAmounts row={row} />
                    <Checkbox
                      checked
                      pointerEvents="none"
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    />
                  </ListItemTrailing>
                </ListItem>
              ))}
            </React.Fragment>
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
