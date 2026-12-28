import { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { log } from "@ledgerhq/logs";
import { addressFromDeviceResponse } from "@ledgerhq/coin-casper/logic";
import type { CasperSigner } from "./types";

function resolver(signerContext: SignerContext<CasperSigner>): GetAddressFn {
  return async (deviceId: string, { path, verify }: GetAddressOptions) => {
    log("debug", "start getAddress process");

    const r = await signerContext(deviceId, signer =>
      verify ? signer.showAddressAndPubKey(path) : signer.getAddressAndPubKey(path),
    );

    return {
      path,
      address: addressFromDeviceResponse(r),
      publicKey: r.publicKey.toString("hex"),
    };
  };
}

export default resolver;
