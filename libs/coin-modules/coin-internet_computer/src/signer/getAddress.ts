import { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { ICPSigner } from "../types";

function resolver(signerContext: SignerContext<ICPSigner>): GetAddressFn {
  return async (deviceId: string, { path, verify }: GetAddressOptions) => {
    const { r } = await signerContext(deviceId, async signer => {
      const r = verify
        ? await signer.showAddressAndPubKey(path)
        : await signer.getAddressAndPubKey(path);

      return { r };
    });

    if (!r.address || !r.publicKey) {
      throw Error("Failed to get address from device");
    }

    return {
      path,
      address: Buffer.from(r.address).toString("hex"),
      principalText: r.principalText,
      publicKey: Buffer.from(r.publicKey).toString("hex"),
    };
  };
}

export default resolver;
