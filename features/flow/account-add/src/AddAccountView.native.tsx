import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { AddAccountActions } from "./AddAccountActions";
import { AddAccountHeader } from "./AddAccountHeader";
import { AddAccountItem } from "./AddAccountItem";
import { AddAccountScanning } from "./AddAccountScanning";
import { AddAccountSectionTitle } from "./AddAccountSectionTitle";
import type { AddAccountViewProps } from "./AddAccountView.types";

export function AddAccountView({
  visible,
  scanning,
  scanningBackground,
  title,
  sections,
  networkIcon,
  notice,
  continueLabel,
  canContinue,
  busy,
  onToggle,
  onEditName,
  onContinue,
}: AddAccountViewProps) {
  if (!scanning && !visible) return null;
  return (
    <>
      <Box lx={{ backgroundColor: "canvas" }} style={StyleSheet.absoluteFill} />
      {scanning ? scanningBackground : null}
      {scanning ? (
        <AddAccountScanning {...scanning} />
      ) : (
        <Box lx={{ flex: 1 }} testID="add-account-selection">
          <AddAccountHeader title={title} notice={notice} />
          <ScrollView style={{ flex: 1 }} testID="add-account-rows">
            <Box lx={{ paddingHorizontal: "s16", paddingTop: "s8", gap: "s12" }}>
              {sections.map(section => (
                <React.Fragment key={section.id}>
                  <AddAccountSectionTitle title={section.title} />
                  {section.rows.map(row => (
                    <AddAccountItem
                      key={row.accountUUID}
                      row={row}
                      networkIcon={networkIcon}
                      onToggle={onToggle}
                      onEditName={onEditName}
                    />
                  ))}
                </React.Fragment>
              ))}
            </Box>
          </ScrollView>
          <AddAccountActions
            continueLabel={continueLabel}
            canContinue={canContinue}
            busy={busy}
            onContinue={onContinue}
          />
        </Box>
      )}
    </>
  );
}
