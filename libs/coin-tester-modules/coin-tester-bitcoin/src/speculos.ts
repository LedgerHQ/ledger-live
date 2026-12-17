import Btc from "@ledgerhq/hw-app-btc";
import * as bitcoin from "bitcoinjs-lib";
import type { BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin/config";
import { signPsbtWithPaymentTransaction } from "@ledgerhq/live-common/families/bitcoin/paymentTransactionSigner";
import type { GenericBitcoinSigner } from "./signer";

async function post(url: string, body: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

const screenTexts = async (api: string): Promise<string[]> => {
  const response = await fetch(`${api}/events?currentscreenonly=true`);
  const { events } = (await response.json()) as { events: { text: string }[] };
  return events.map(event => event.text);
};

const press = (api: string, button: "right" | "both") =>
  post(`${api}/button/${button}`, { action: "press-and-release" });

const APPROVAL = /^(Accept|Approve|Sign|Continue)/;

/**
 * Walks the review screens of a Nano S+ until the APDU in flight is answered: on a screen offering
 * an approval it presses both buttons, elsewhere the right one.
 */
async function approveUntil(api: string, done: () => boolean): Promise<void> {
  while (!done()) {
    const texts = await screenTexts(api).catch(() => []);
    if (done()) return;
    if (texts.length > 0 && !texts.some(text => /is ready/.test(text))) {
      await press(api, texts.some(text => APPROVAL.test(text)) ? "both" : "right");
    }
    await new Promise(resolve => setTimeout(resolve, 150));
  }
}

/**
 * The part of a `@ledgerhq/hw-transport` Transport that hw-app-btc uses, over the REST API of
 * Speculos. The screens are approved while an APDU waits for the user.
 */
export function speculosTransport(api: string) {
  return {
    // One app call at a time, as a Transport locks them: a call of app-bitcoin-new is several
    // APDUs, and two calls in flight would interleave them.
    decorateAppAPIMethods(self: Record<string, unknown>, methods: string[]) {
      let queue: Promise<unknown> = Promise.resolve();
      for (const method of methods) {
        const call = self[method] as (...args: unknown[]) => Promise<unknown>;
        self[method] = (...args: unknown[]) => {
          const result = queue.then(() => call.apply(self, args));
          queue = result.catch(() => undefined);
          return result;
        };
      }
    },
    setScrambleKey: () => undefined,
    async send(
      cla: number,
      ins: number,
      p1: number,
      p2: number,
      data: Buffer = Buffer.alloc(0),
      statusList: number[] = [0x9000],
    ): Promise<Buffer> {
      const apdu = Buffer.concat([Buffer.from([cla, ins, p1, p2, data.length]), data]);
      let answered = false;
      const approving = approveUntil(api, () => answered);
      try {
        const { data: hex } = (await post(`${api}/apdu`, { data: apdu.toString("hex") })) as {
          data: string;
        };
        const response = Buffer.from(hex, "hex");
        const status = response.readUInt16BE(response.length - 2);
        if (!statusList.includes(status)) {
          throw new Error(
            `APDU ${apdu.subarray(0, 4).toString("hex")}: status ${status.toString(16)}`,
          );
        }
        return response;
      } finally {
        answered = true;
        await approving;
      }
    },
  };
}

// A segwit address keeps its program and version under the other network's prefix; any other is
// re-encoded from its output script.
const reencode = (
  address: string,
  { from, to }: { from: bitcoin.Network; to: bitcoin.Network },
) => {
  if (address.toLowerCase().startsWith(`${from.bech32}1`)) {
    const { data, version } = bitcoin.address.fromBech32(address);
    return bitcoin.address.toBech32(data, version, to.bech32);
  }
  return bitcoin.address.fromOutputScript(bitcoin.address.toOutputScript(address, from), to);
};

const formatOf = (path: string) =>
  path.startsWith("86'")
    ? "bech32m"
    : path.startsWith("84'")
      ? "bech32"
      : path.startsWith("49'")
        ? "p2sh"
        : "legacy";

/**
 * A {@link GenericBitcoinSigner} on a bitcoin-family app running in Speculos: addresses and
 * xpubs come from the app, and the generic framework's PSBT is signed through
 * `createPaymentTransaction`, as Ledger Wallet signs with these apps.
 */
export function buildSpeculosSigner({
  api,
  currency,
  xpubVersion,
  config,
  addressNetwork,
}: {
  /** The REST API of a Speculos running the app, e.g. `http://127.0.0.1:5000`. */
  api: string;
  currency: string;
  xpubVersion: number;
  config: BitcoinCoinConfig;
  /** Re-encodes the app's addresses for another network: the Bitcoin Test app shows testnet ones. */
  addressNetwork?: { from: bitcoin.Network; to: bitcoin.Network };
}): GenericBitcoinSigner {
  const btc = new Btc({ transport: speculosTransport(api.replace(/\/$/, "")) as never, currency });
  return {
    getAddress: async path => {
      const { bitcoinAddress, publicKey } = await btc.getWalletPublicKey(path, {
        format: formatOf(path),
      });
      const address = addressNetwork ? reencode(bitcoinAddress, addressNetwork) : bitcoinAddress;
      return { address, publicKey };
    },
    getXpub: path => btc.getWalletXpub({ path, xpubVersion }),
    signTransaction: (path, unsignedPsbtBase64, options) =>
      signPsbtWithPaymentTransaction(btc, config as never, unsignedPsbtBase64, {
        path,
        ...(options?.inputPaths ? { inputPaths: options.inputPaths } : {}),
      }),
  };
}
