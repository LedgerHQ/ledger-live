import React from "react";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import {
  IconButton,
  ListItem,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { DeleteCircleFill } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsSheet } from "@features/flow-settings";
import type { HiddenTokensSheetViewProps } from "../../AssetManagement.types";

type HiddenTokensSheetProps = Readonly<{ sheet: HiddenTokensSheetViewProps }>;

export function HiddenTokensSheet({ sheet }: HiddenTokensSheetProps) {
  return (
    <SettingsSheet
      isOpen={sheet.isOpen}
      title={sheet.title}
      description={sheet.description}
      onClose={sheet.onClose}
      testID="settings-asset-management-hidden-tokens"
    >
      {sheet.tokens.length === 0 ? (
        <Text typography="body2" lx={{ color: "muted" }}>
          {sheet.emptyLabel}
        </Text>
      ) : (
        sheet.tokens.map(token => (
          <ListItem key={token.id} testID={token.testID}>
            <ListItemLeading>
              <CryptoIcon ledgerId={token.id} ticker={token.ticker} size={48} />
              <ListItemTitle>{token.name}</ListItemTitle>
            </ListItemLeading>
            <ListItemTrailing>
              <IconButton
                appearance="transparent"
                size="md"
                icon={DeleteCircleFill}
                accessibilityLabel={token.showLabel}
                onPress={token.onShow}
              />
            </ListItemTrailing>
          </ListItem>
        ))
      )}
    </SettingsSheet>
  );
}
