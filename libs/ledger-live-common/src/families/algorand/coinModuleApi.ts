import { createApi as createAlgorandApi } from "@ledgerhq/coin-algorand/api";
import type { CoinModuleImpl } from "@ledgerhq/coin-module-framework/api/index";
import type { AssetInfo, Operation, StringMemo } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

// coin-algorand emits the note as a typed `StringMemo`, the shape coin-service and A4 read, while
// the generic bridge and the legacy bridge keep the base64 note string as the operation memo.
const withNoteValue = (operation: Operation): Operation => {
  const memo = operation.details?.memo as StringMemo<string> | undefined;
  if (memo?.type !== "string" || memo.kind !== "note") return operation;

  return { ...operation, details: { ...operation.details, memo: memo.value } };
};

function withOwner<T extends { asset: AssetInfo }>(item: T, address: string): T {
  return item.asset.type === "asa"
    ? { ...item, asset: { ...item.asset, assetOwner: address } }
    : item;
}

// Config is resolved from the Context bound in getCoinModuleApi (framework v6), so createApi() takes none.
export const createLocalAlgorandApi = (_currencyId: string) => {
  const api = createAlgorandApi();

  return {
    ...api,
    getBalance: async (context, address, options) => {
      const balances = await api.getBalance(context, address, options);
      return balances.map(balance => withOwner(balance, address));
    },
    listOperations: async (context, address, options) => {
      const page = await api.listOperations(context, address, options);
      const items = page.items.map(item => withNoteValue(withOwner(item, address)));
      return { ...page, items };
    },
  } as CoinModuleImpl<any> & BridgeApi;
};
