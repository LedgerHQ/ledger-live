import { POLKADOT_NULL_ADDRESS } from "@ledgerhq/coin-polkadot/constants";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { loadBridgeExtensionsForFamily } from "../../coin-modules/registry";

describe("polkadot bridge extensions", () => {
  it.each(["polkadot", "westend", "assethub_polkadot", "assethub_westend"])(
    "names the legacy estimation recipient for %s",
    async currencyId => {
      const extensions = await loadBridgeExtensionsForFamily("polkadot");
      const account = genAccount("estimation", { currency: getCryptoCurrencyById(currencyId) });

      expect(extensions.getEstimationRecipient?.(account)).toBe(POLKADOT_NULL_ADDRESS);
    },
  );
});
