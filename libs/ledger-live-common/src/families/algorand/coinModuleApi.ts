import { createApi as createAlgorandApi } from "@ledgerhq/coin-algorand/api";
import type { CoinModuleImpl } from "@ledgerhq/coin-module-framework/api/index";
import type { Operation, StringMemo } from "@ledgerhq/coin-module-framework/api/types";
import type { BridgeApi } from "@ledgerhq/ledger-wallet-framework/api/types";

// coin-algorand emits the note as a typed `StringMemo`, the shape coin-service and A4 read, while
// the generic bridge and the legacy bridge keep the base64 note string as the operation memo.
const withNoteValue = (operation: Operation): Operation => {
  const memo = operation.details?.memo as StringMemo<string> | undefined;
  if (memo?.type !== "string" || memo.kind !== "note") return operation;

  return { ...operation, details: { ...operation.details, memo: memo.value } };
};

// Config is resolved from the Context bound in getCoinModuleApi (framework v6), so createApi() takes none.
export const createLocalAlgorandApi = (_currencyId: string) => {
  const api = createAlgorandApi();

  return {
    ...api,
    listOperations: async (context, address, options) => {
      const page = await api.listOperations(context, address, options);
      return { ...page, items: page.items.map(withNoteValue) };
    },
  } as CoinModuleImpl<any> & BridgeApi;
};
