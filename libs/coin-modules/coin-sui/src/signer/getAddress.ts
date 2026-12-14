import type { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import type { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { SuiSigner } from "../types";
import { ensureAddressFormat } from "../utils";

const resolver = (signerContext: SignerContext<SuiSigner>, logger: Logger): GetAddressFn => {
  return async (deviceId: string, { path, verify }: GetAddressOptions) => {
    logger("debug", "start getAddress process");

    const result = await signerContext(deviceId, signer => signer.getPublicKey(path, verify));

    if (!result.address || !result.publicKey) {
      throw Error("Failed to get address from device");
    }

    return {
      address: ensureAddressFormat(Buffer.from(result.address).toString("hex")),
      publicKey: Buffer.from(result.publicKey).toString("hex"),
      path,
    };
  };
};

export default resolver;
