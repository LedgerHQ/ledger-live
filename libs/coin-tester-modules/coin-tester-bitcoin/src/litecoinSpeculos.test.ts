import * as bitcoin from "bitcoinjs-lib";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { getNetworkParameters } from "@ledgerhq/coin-bitcoin/networks";
import { bitcoinDefaults, type BitcoinCoinConfig } from "@ledgerhq/coin-bitcoin/config";
import { bitcoinConfig } from "@ledgerhq/live-common/families/bitcoin/config";
import { accountModuleGetAccountShape } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/getAccountShape";
import { buildSpeculosSigner } from "./speculos";

jest.setTimeout(120_000);

// Litecoin mainnet as bitcoinjs-lib describes a network (the Litecoin Core chain parameters).
const LITECOIN: bitcoin.Network = {
  messagePrefix: "\x19Litecoin Signed Message:\n",
  bech32: "ltc",
  bip32: { public: 0x019da462, private: 0x019d9cfe },
  pubKeyHash: 0x30,
  scriptHash: 0x32,
  wif: 0xb0,
};
// The witness program of the regtest scenarios' recipient, as a Litecoin address.
const RECIPIENT = bitcoin.address.toBech32(
  Buffer.from("ec91fbc9785cce74d3fa1f64215149278e9b9a01", "hex"),
  0,
  "ltc",
);

const MODES = [
  { label: "legacy", derivationMode: "", purpose: "44'" },
  { label: "segwit", derivationMode: "segwit", purpose: "49'" },
  { label: "native segwit", derivationMode: "native_segwit", purpose: "84'" },
];

const config = { ...bitcoinDefaults.litecoin, network: "litecoin" } as unknown as BitcoinCoinConfig;

// Needs a Speculos running the Litecoin app (`SPECULOS_LITECOIN_API_URL`); mainnet explorer reads.
const api = process.env.SPECULOS_LITECOIN_API_URL;
(api ? describe : describe.skip)("Litecoin app in Speculos and the UTXO account module", () => {
  const currency = getCryptoCurrencyById("litecoin");
  const signer = () =>
    buildSpeculosSigner({
      api: api!,
      currency: "litecoin",
      xpubVersion: getNetworkParameters("litecoin").xpubVersion.readUInt32BE(0),
      config,
    });

  beforeAll(() => {
    LiveConfig.setConfig(bitcoinConfig);
  });

  it.each(MODES)(
    "derives from the app's $label xpub the address the app shows",
    async ({ derivationMode, purpose }) => {
      const accountPath = `${purpose}/2'/0'`;
      const xpub = await signer().getXpub(accountPath);
      const device = await signer().getAddress(`${accountPath}/0/0`);
      const shape = await accountModuleGetAccountShape("bitcoin", "local")(
        {
          address: "",
          currency,
          derivationMode,
          derivationPath: accountPath,
          index: 0,
          initialAccount: {
            id: `js:2:litecoin:${xpub}:${derivationMode}`,
            xpub,
            currency,
            derivationMode,
            index: 0,
            freshAddress: "",
            freshAddressPath: `${accountPath}/0/0`,
            operations: [],
            pendingOperations: [],
          },
        } as never,
        { paginationConfig: {}, blacklistedTokenIds: [] } as never,
      );
      // The Speculos seed holds no litecoin: the fresh address is the first one.
      expect(shape.freshAddressPath).toBe(`${accountPath}/0/0`);
      expect(shape.freshAddress).toBe(device.address);
    },
  );

  it("signs a native segwit payment that verifies against the app's key", async () => {
    const path = "84'/2'/0'/0/0";
    const { publicKey } = await signer().getAddress(path);
    const pubkey = Buffer.from(secp256k1.Point.fromHex(publicKey).toBytes(true));
    const payment = bitcoin.payments.p2wpkh({ pubkey, network: LITECOIN });

    // A previous transaction paying the app's address, built here: the app checks the spent amount
    // against it, and nothing is broadcast.
    const previous = new bitcoin.Transaction();
    previous.version = 1;
    previous.addInput(Buffer.alloc(32, 1), 0);
    previous.addOutput(payment.output!, 1_000_000n);

    const toPsbt = () =>
      new bitcoin.Psbt({ network: LITECOIN })
        .setVersion(1)
        .addInput({
          hash: previous.getId(),
          index: 0,
          sequence: 0xfffffffd,
          nonWitnessUtxo: previous.toBuffer(),
          witnessUtxo: { script: payment.output!, value: 1_000_000n },
        })
        .addOutput({ address: RECIPIENT, value: 990_000n });

    const signed = bitcoin.Transaction.fromHex(
      await signer().signTransaction(path, toPsbt().toBase64()),
    );

    expect(signed.outs.map(out => [Buffer.from(out.script).toString("hex"), out.value])).toEqual([
      [Buffer.from(bitcoin.address.toOutputScript(RECIPIENT, LITECOIN)).toString("hex"), 990_000n],
    ]);
    const [signature, signingKey] = signed.ins[0].witness;
    expect(Buffer.from(signingKey).equals(pubkey)).toBe(true);
    const check = toPsbt();
    check.updateInput(0, { partialSig: [{ pubkey, signature: Buffer.from(signature) }] });
    expect(
      check.validateSignaturesOfInput(0, (key, hash, sig) =>
        secp256k1.verify(sig, hash, key, { prehash: false }),
      ),
    ).toBe(true);
  });
});
