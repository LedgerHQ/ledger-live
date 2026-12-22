import { parseCraftedTransaction } from "@ledgerhq/coin-polkadot/logic";
import polkadotResolver from "@ledgerhq/coin-polkadot/signer/index";
import type { PolkadotSigner } from "@ledgerhq/coin-polkadot/types/signer";
import type Transport from "@ledgerhq/hw-transport";
import type { GetAddressFn } from "@ledgerhq/ledger-wallet-framework/bridge/getAddressWrapper";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { CoinFrameworkSigner } from "../../bridge/generic-coin-framework/types";
import { executeWithSigner, type CreateSigner } from "../../bridge/setup";
import { createSigner as createDeviceSigner } from "./setup";

export type PolkadotFrameworkSigner = {
  getAddress(
    path: string,
    options?: { verify?: boolean; derivationMode?: string },
  ): Promise<{ path: string; address: string; publicKey: string }>;
  signTransaction(path: string, unsigned: string): Promise<string>;
};

export const createSigner: CreateSigner<PolkadotFrameworkSigner> = (transport: Transport) => {
  const device: PolkadotSigner = createDeviceSigner(transport);
  return {
    async getAddress(path, options) {
      const { address, pubKey } = await device.getAddress(path, 0, options?.verify);
      return {
        path,
        address,
        publicKey: pubKey,
      };
    },
    async signTransaction(path, unsigned) {
      const { payload, metadataBlob } = parseCraftedTransaction(unsigned);
      const { signature } = await device.sign(path, payload, metadataBlob);
      if (!signature) {
        throw new Error("Polkadot signer returned no signature");
      }
      return signature;
    },
  };
};

export const polkadotGetAddress = (signerContext: SignerContext<PolkadotSigner>): GetAddressFn =>
  polkadotResolver(signerContext);

const context = executeWithSigner(createSigner);
const getAddress = polkadotGetAddress(executeWithSigner(createDeviceSigner));

export default {
  context,
  getAddress,
} satisfies CoinFrameworkSigner<PolkadotFrameworkSigner>;
