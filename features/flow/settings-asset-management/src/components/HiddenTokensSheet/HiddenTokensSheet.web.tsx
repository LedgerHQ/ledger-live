import React from "react";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import {
  IconButton,
  ListItem,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
} from "@ledgerhq/lumen-ui-react";
import { DeleteCircleFill } from "@ledgerhq/lumen-ui-react/symbols";
import { SettingsSheet } from "@features/flow-settings";
import type { HiddenTokensSheetViewProps } from "../../AssetManagement.types";

type HiddenTokensSheetProps = Readonly<{ sheet: HiddenTokensSheetViewProps }>;

export function HiddenTokensSheet({ sheet }: HiddenTokensSheetProps) {
  return (
    <SettingsSheet
      isOpen={sheet.isOpen}
      title={sheet.title}
      description={sheet.description}
      headerDensity="expanded"
      onClose={sheet.onClose}
      testID="settings-asset-management-hidden-tokens"
    >
      <div className="flex max-h-[400px] flex-col overflow-y-auto">
        {sheet.tokens.length === 0 ? (
          <span className="body-2 text-muted">{sheet.emptyLabel}</span>
        ) : (
          sheet.tokens.map(token => (
            <ListItem key={token.id} className="shrink-0" data-testid={token.testID}>
              <ListItemLeading>
                <CryptoIcon ledgerId={token.id} ticker={token.ticker} size={48} />
                <ListItemTitle className="body-2-semi-bold">{token.name}</ListItemTitle>
              </ListItemLeading>
              <ListItemTrailing>
                <IconButton
                  appearance="transparent"
                  size="md"
                  icon={DeleteCircleFill}
                  aria-label={token.showLabel}
                  tooltip
                  onClick={token.onShow}
                />
              </ListItemTrailing>
            </ListItem>
          ))
        )}
      </div>
    </SettingsSheet>
  );
}
