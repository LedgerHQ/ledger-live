import filecoinResolver from "@ledgerhq/coin-filecoin/signer/index";
import type Transport from "@ledgerhq/hw-transport";
import type { CoinFrameworkSigner } from "../../bridge/generic-coin-framework/types";
import { executeWithSigner, type CreateSigner } from "../../bridge/setup";
import { createSigner as createDeviceSigner } from "./setup";

export type FilecoinFrameworkSigner = {
  getAddress(
    path: string,
    options?: { verify?: boolean; derivationMode?: string },
  ): Promise<{ path: string; address: string; publicKey: string }>;
  signTransaction(path: string, unsigned: string): Promise<string>;
};

function cborFromCraftedTx(unsigned: string): Buffer {
  const parsed: unknown = JSON.parse(unsigned);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("cbor" in parsed) ||
    typeof parsed.cbor !== "string"
  ) {
    throw new Error("Filecoin signer: crafted transaction is missing cbor");
  }
  return Buffer.from(parsed.cbor, "base64");
}

export const createSigner: CreateSigner<FilecoinFrameworkSigner> = (transport: Transport) => {
  const device = createDeviceSigner(transport);
  return {
    async getAddress(path, options) {
      const r = options?.verify
        ? await device.showAddressAndPubKey(path)
        : await device.getAddressAndPubKey(path);
      return {
        path,
        address: r.addrString,
        publicKey: Buffer.from(r.compressed_pk).toString("hex"),
      };
    },
    async signTransaction(path, unsigned) {
      const { signature_compact } = await device.sign(path, cborFromCraftedTx(unsigned));
      if (!signature_compact?.length) {
        throw new Error("Filecoin signer: the device returned no signature");
      }
      // `combine` takes the 65-byte compact signature in base64.
      return Buffer.from(signature_compact).toString("base64");
    },
  };
};

const context = executeWithSigner(createSigner);
const getAddress = filecoinResolver(executeWithSigner(createDeviceSigner));

export default {
  context,
  getAddress,
} satisfies CoinFrameworkSigner<FilecoinFrameworkSigner>;
