import { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { normalizePublicKeyForAddress } from "@ledgerhq/coin-tezos/logic-public";
import type { TezosSigner } from "./types";
import { curveForPath } from "./curve";

const getAddress = (signerContext: SignerContext<TezosSigner>): GetAddressFn => {
  return async (deviceId: string, { path, verify, curve: explicitCurve }: GetAddressOptions) => {
    const curve = curveForPath(path, explicitCurve);
    const r = await signerContext(deviceId, async signer => {
      const { address, publicKey: raw } = await signer.getAddress(path, {
        verify: !!verify,
        curve,
      });
      return { address, publicKey: normalizePublicKeyForAddress(raw, address) ?? raw };
    });
    return { ...r, path };
  };
};

export default getAddress;
