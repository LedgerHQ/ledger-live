import { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import { GetAddressOptions } from "@ledgerhq/ledger-wallet-framework/derivation";
import { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import eip55 from "eip55";
import { CeloSigner } from ".";
import type { CeloContext } from "../config";

/*
NOTE: we should use the evm resolver for celo, but due to the signer types conflicting for now 
we are using a separate resolver
*/
const resolver = (signerContext: SignerContext<CeloSigner>, context: CeloContext): GetAddressFn => {
  return async (deviceId: string, { path, verify, currency }: GetAddressOptions) => {
    const chainId = (await context.config(currency.id)).chainId.toString();
    const { address, publicKey } = await signerContext(deviceId, signer =>
      signer.getAddress(path, verify, false, chainId),
    );

    return {
      address: eip55.encode(address),
      publicKey,
      path,
    };
  };
};

export default resolver;
