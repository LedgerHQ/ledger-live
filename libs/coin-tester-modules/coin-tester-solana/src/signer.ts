import { derivePath } from "ed25519-hd-key";
import { generateMnemonic, mnemonicToSeed } from "bip39";
import {
  createKeyPairFromPrivateKeyBytes,
  getAddressEncoder,
  getAddressFromPublicKey,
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
    createKeyPairFromPrivateKeyBytes(derivePath(`m/${path}`, seedHex).key);

  const coinframework: CoinFrameworkSolanaSigner = {
    getAddress: async (path: string) => {
      const address = await getAddressFromPublicKey((await keyPair(path)).publicKey);
      return { address: Buffer.from(getAddressEncoder().encode(address)), publicKey: address };
    },
    signTransaction: async (path: string, txBase64: string) => {
      const { privateKey } = await keyPair(path);
      const { messageBytes } = getTransactionDecoder().decode(Buffer.from(txBase64, "base64"));
      return Buffer.from(await signBytes(privateKey, messageBytes)).toString("hex");
    },
  };

  return { coinframework };
}
