import { derivePath } from "ed25519-hd-key";
import { generateMnemonic, mnemonicToSeed } from "bip39";
import {
  createKeyPairSignerFromPrivateKeyBytes,
  getAddressEncoder,
  getTransactionDecoder,
  signBytes,
} from "@solana/kit";
import type { SolanaSigner as CoinFrameworkSolanaSigner } from "@ledgerhq/live-common/families/solana/signer";

export type Signers = {
  coinframework: CoinFrameworkSolanaSigner;
};

export async function buildSigners(): Promise<Signers> {
  const mnemonic = generateMnemonic();
  const seed = await mnemonicToSeed(mnemonic);
  const seedHex = seed.toString("hex");

  const keyPair = (path: string) =>
    createKeyPairSignerFromPrivateKeyBytes(derivePath(`m/${path}`, seedHex).key);

  const coinframework: CoinFrameworkSolanaSigner = {
    getAddress: async (path: string) => {
      const { address } = await keyPair(path);
      return { address: Buffer.from(getAddressEncoder().encode(address)), publicKey: address };
    },
    signTransaction: async (path: string, txBase64: string) => {
      const { keyPair: signingKeyPair } = await keyPair(path);
      const { messageBytes } = getTransactionDecoder().decode(Buffer.from(txBase64, "base64"));
      const signature = await signBytes(signingKeyPair.privateKey, messageBytes);
      return Buffer.from(signature).toString("hex");
    },
  };

  return { coinframework };
}
