import { Linking } from "react-native";
import { extractTokensFromState } from "@domain/api-currency-token";
import { readTokenById } from "@features/platform-currencies";
import { findCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { ReceiveToolTrigger } from "@devtools/bindings";
import { useOpenReceiveDrawer } from "LLM/features/Receive";
import { ScreenName } from "~/const";
import { findReceiveAccountEntry } from "@features/flow-receive";
import { useStore } from "~/context/hooks";

export function useReceiveDevToolTrigger(): ReceiveToolTrigger {
  const store = useStore();
  const { openReceiveForAccount, handleOpenReceiveDrawer } = useOpenReceiveDrawer({
    sourceScreenName: ScreenName.DebugDevTools,
  });
  return {
    onReceive: async ({ assetId, accountUUID }) => {
      const state = store.getState();
      const entry = findReceiveAccountEntry(state.accountEntries, accountUUID);
      if (!entry) return;
      const accountId = entry.legacyId ?? entry.accountUUID;
      const currency =
        findCryptoCurrencyById(assetId) ??
        extractTokensFromState(state).find(token => token.data.id === assetId)?.data ??
        (await readTokenById(store.dispatch, assetId).catch(() => undefined));
      if (currency) {
        openReceiveForAccount({
          accountId,
          parentId: currency.type === "TokenCurrency" ? accountId : undefined,
          currency,
        });
      }
    },
    onPickAsset: () => handleOpenReceiveDrawer(),
    onOpenDeeplink: url => Linking.openURL(url),
  };
}
