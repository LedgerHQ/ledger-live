import { makeScanAccounts } from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { CurrencyBridge } from "@ledgerhq/types-live";
import { getBridgeApi } from "./bridge";
import { genericGetAccountShape } from "./getAccountShape";
import { accountModuleGetAccountShape } from "./account-module/getAccountShape";
import { genericGetAccountShape as accountModuleScanShape } from "./account-module/bridge";
import { usesAccountModule } from "./account-module/route";
import { getSigner } from "./signer";
import type { CoinFrameworkSigner } from "./types";
import { postSync } from "./postSync";
import { genericAccountBalances } from "./utils";

export async function getCoinFrameworkCurrencyBridge(
  network: string,
  kind: string,
  customSigner?: CoinFrameworkSigner,
): Promise<CurrencyBridge> {
  const signer = customSigner ?? (await getSigner(network));
  const { getAccountXpub } = signer;
  // A signer that reads extended public keys keys each discovered account on one, which the account
  // module then serves; any other account is keyed on its address.
  const getAccountShape = getAccountXpub
    ? accountModuleGetAccountShape(network, kind, ({ currency, deviceId }, path) =>
        // An empty id is the USB device's.
        deviceId === undefined || deviceId === null
          ? Promise.resolve(undefined)
          : getAccountXpub(deviceId, { currency, path }),
      )
    : (info, syncConfig) =>
        (usesAccountModule(info.currency)
          ? accountModuleScanShape(network, kind)
          : genericGetAccountShape(network, kind))(info, syncConfig);
  return {
    scanAccounts: makeScanAccounts({
      getAccountShape,
      getAddressFn: signer.getAddress.bind(signer),
      getAddressLookup: async currency => {
        const bridgeApi = await getBridgeApi(currency, network);
        return bridgeApi.addressLookup;
      },
      postSync,
      getAccountBalances: genericAccountBalances,
    }),
  };
}
