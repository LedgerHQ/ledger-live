import React from "react";
import CryptoIcon from "@ledgerhq/crypto-icons/native";
import {
  Box,
  IconButton,
  ListItem,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Spot,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { DeleteCircleFill, EyeCross } from "@ledgerhq/lumen-ui-rnative/symbols";
import { TrackScreen } from "@shared/analytics-react";
import type { HiddenAssetsViewProps } from "./HiddenAssets.types";

export function HiddenAssetsView({ emptyLabel, tokens, testID }: HiddenAssetsViewProps) {
  return (
    <>
      <TrackScreen category="Settings" name="Hidden Assets" />
      {tokens.length === 0 ? (
        <Box
          lx={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: "s24",
            paddingHorizontal: "s16",
            paddingVertical: "s48",
          }}
          testID={testID}
        >
          <Spot appearance="muted" icon={EyeCross} size={72} />
          <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {emptyLabel}
          </Text>
        </Box>
      ) : (
        <Box lx={{ gap: "s8", paddingTop: "s16" }} testID={testID}>
          {tokens.map(token => (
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
          ))}
        </Box>
      )}
    </>
  );
}
