import React from "react";
import { Box, Button, Spinner, Text, TextInput } from "@ledgerhq/lumen-ui-rnative";
import { SettingsScrollView } from "@features/flow-settings/native";
import KeyboardView from "~/components/KeyboardView";
import { ToggleRow } from "./components/ToggleRow";
import type { MockAccountsByTypeToolViewModelResult } from "./useMockAccountsByTypeToolViewModel";

export function MockAccountsByTypeToolView({
  includeCryptos,
  includeStablecoins,
  includeStocks,
  includeTestnet,
  includeEmpty,
  countInput,
  stablecoinsLoading,
  stocksLoading,
  isValid,
  isReady,
  onToggleCryptos,
  setIncludeStablecoins,
  setIncludeStocks,
  onToggleTestnet,
  setIncludeEmpty,
  setCountInput,
  onGenerate,
  insetBottom,
}: Readonly<MockAccountsByTypeToolViewModelResult>) {
  return (
    <KeyboardView>
      <Box lx={{ flex: 1 }} style={{ paddingBottom: insetBottom }}>
        <SettingsScrollView>
          <ToggleRow
            label="Cryptos"
            description="Mainnet crypto accounts (random currencies)"
            value={includeCryptos}
            onValueChange={onToggleCryptos}
          />
          <ToggleRow
            label="Stablecoins"
            description="1 account per network (ETH · Tron · Algorand) with 10 stablecoin sub-accounts"
            value={includeStablecoins}
            onValueChange={setIncludeStablecoins}
          />
          <ToggleRow
            label="Stocks"
            description="Tokenized stocks from DADA (category=stocks) as sub-accounts under their network"
            value={includeStocks}
            onValueChange={setIncludeStocks}
          />
          <ToggleRow
            label="Testnets"
            description="Include testnet currencies in the crypto pool"
            value={includeTestnet}
            onValueChange={onToggleTestnet}
          />
          <ToggleRow
            label="Empty account"
            description="Ethereum 41, an Ethereum account with no transactions"
            value={includeEmpty}
            onValueChange={setIncludeEmpty}
          />

          <Box lx={{ paddingHorizontal: "s16", paddingTop: "s16", paddingBottom: "s12" }}>
            <Text typography="body2SemiBold" lx={{ color: "muted", marginBottom: "s8" }}>
              Crypto accounts count
            </Text>
            <TextInput
              value={countInput}
              onChangeText={setCountInput}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="10"
            />

            {!isValid && (
              <Text typography="body2" lx={{ color: "error", marginTop: "s8" }}>
                Select at least one account type.
              </Text>
            )}

            {includeStablecoins && stablecoinsLoading && (
              <Box lx={{ flexDirection: "row", alignItems: "center", marginTop: "s8" }}>
                <Spinner size={16} />
                <Text typography="body2" lx={{ color: "muted", marginLeft: "s8" }}>
                  Loading stablecoin data…
                </Text>
              </Box>
            )}

            {includeStocks && stocksLoading && (
              <Box lx={{ flexDirection: "row", alignItems: "center", marginTop: "s8" }}>
                <Spinner size={16} />
                <Text typography="body2" lx={{ color: "muted", marginLeft: "s8" }}>
                  Loading stock data…
                </Text>
              </Box>
            )}
          </Box>
        </SettingsScrollView>

        <Box lx={{ paddingHorizontal: "s16" }} style={{ paddingBottom: insetBottom > 0 ? 0 : 24 }}>
          <Button appearance="base" isFull onPress={onGenerate} disabled={!isReady}>
            Generate accounts
          </Button>
        </Box>
      </Box>
    </KeyboardView>
  );
}
