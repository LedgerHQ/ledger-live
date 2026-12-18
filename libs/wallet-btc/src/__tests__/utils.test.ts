import BigNumber from "bignumber.js";
import * as bech32 from "bech32";
import bs58check from "bs58check";
import { bech32m } from "../crypto/bech32m";

import * as utils from "../utils";
import { Currency } from "../crypto/types";
import cryptoFactory from "../crypto/factory";
import { DerivationModes } from "../";

function validateAddrs(addresses: string[], currency: Currency, expectedValid: boolean) {
  addresses.forEach((address: string) => {
    expect(utils.isValidAddress(address, currency)).toEqual(expectedValid);
  });
}

function toBech32(
  data: Buffer,
  version: number,
  prefix: string,
  //bech32variant: BechLib // FIXME Restore this
  bech32variant: any,
): string {
  const words = bech32.toWords(data);
  words.unshift(version);

  return bech32variant.encode(prefix, words);
}

const v0addrEncodedWithBase32 = toBech32(
  Buffer.from("7777777777777777777777777777777777777777777777777777777777777777", "hex"),
  0,
  "bc",
  bech32,
);
const v1addrEncodedWithBase32m = toBech32(
  Buffer.from("7777777777777777777777777777777777777777777777777777777777777777", "hex"),
  1,
  "bc",
  bech32m,
);
const v0addrEncodedWithBase32m = toBech32(
  Buffer.from("7777777777777777777777777777777777777777777777777777777777777777", "hex"),
  0,
  "bc",
  bech32m,
);
const v1addrEncodedWithBase32 = toBech32(
  Buffer.from("7777777777777777777777777777777777777777777777777777777777777777", "hex"),
  1,
  "bc",
  bech32,
);

describe("Unit tests for various utils functions", () => {
  it("Test isValidAddress accepts valid bech32 address", () => {
    const validMainnetAddresses = [
      // bech32
      "BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4",
      v0addrEncodedWithBase32,
      // bech32m
      "bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y",
      "BC1SW50QGDZ25J",
      "bc1zw508d6qejxtdg4y5r3zarvaryvaxxpcs",
      "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0",
      v1addrEncodedWithBase32m,
    ];
    validateAddrs(validMainnetAddresses, "bitcoin", true);

    const validTestnetAddresses = [
      // bech32
      "tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7",
      // bech32m
      "tb1qqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesrxh6hy",
      "tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c",
    ];
    validateAddrs(validTestnetAddresses, "bitcoin_testnet", true);

    const invalidMainnetAddresses = [
      "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqh2y7hd", // Invalid checksum (Bech32 instead of Bech32m)
      "BC1S0XLXVLHEMJA6C4DQV22UAPCTQUPFHLXM9H8Z3K2E72Q4K9HCZ7VQ54WELL", // Invalid checksum (Bech32 instead of Bech32m)
      "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kemeawh", // Invalid checksum (Bech32m instead of Bech32)
      "bc1p38j9r5y49hruaue7wxjce0updqjuyyx0kh56v8s25huc6995vvpql3jow4", // Invalid character in checksum
      "BC130XLXVLHEMJA6C4DQV22UAPCTQUPFHLXM9H8Z3K2E72Q4K9HCZ7VQ7ZWS8R", // Invalid witness version
      "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v07qwwzcrf", // zero padding of more than 4 bits
      "bc1pw5dgrnzv", // Invalid program length (1 byte)
      "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7v8n0nx0muaewav253zgeav", // Invalid program length (41 bytes)
      "BC1QR508D6QEJXTDG4Y5R3ZARVARYV98GJ9P", // Invalid program length for witness version 0 (per BIP141)
      "tb1qqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesrxh6hy", // Testnet addr used on mainnet
      "bc1gmk9yu", // Empty data section
      v0addrEncodedWithBase32m, // Version 0 address must be encoded with bech32
      v1addrEncodedWithBase32, // Version 1 address must be encoded with bech32m
    ];
    validateAddrs(invalidMainnetAddresses, "bitcoin", false);

    const invalidTestnetAddresses = [
      "tc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vq5zuyut", // Invalid human-readable part
      "tb1z0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqglt7rf", // Invalid checksum (Bech32 instead of Bech32m)
      "tb1q0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vq24jc47", // Invalid checksum (Bech32m instead of Bech32)
      "tb1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vq47Zagq", // Mixed case
      "tb1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vpggkg4j", // Non-zero padding in 8-to-5 conversion
      "bc1pw508d6qejxtdg4y5r3zarvary0c5xw7kw508d6qejxtdg4y5r3zarvary0c5xw7kt5nd6y", // Mainnet addr used on testnet
    ];
    validateAddrs(invalidTestnetAddresses, "bitcoin_testnet", false);
  });

  it("isValidAddress should default old validation if currency not provided", () => {
    expect(
      utils.isValidAddress("tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7"),
    ).toEqual(true);
    expect(
      utils.isValidAddress("tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k8"),
    ).toEqual(false);
  });

  it("Test altcoins", () => {
    validateAddrs(
      [
        "1BpEi6DfDAUFd7GtittLSdBeYJvcoaVggu",
        "qqmyc72pkyx8c0ppgeuummq6clzverhxnsk3qh6jcf",
        "bitcoincash:qqmyc72pkyx8c0ppgeuummq6clzverhxnsk3qh6jcf",
      ],
      "bitcoin_cash",
      true,
    );
    validateAddrs(
      [
        "bitcoincash:qqmyc72pkyx8c0ppgeuummq6clzverhxnsk3qh6jc1",
        "1BpEi6DfDAUFd7GtittLSdBeYgvcoaVggu",
      ],
      "bitcoin_cash",
      false,
    );

    validateAddrs(["bitcoincash:qzl0x0982hy9xrh99wdnejx4eecdn02jv58as5p595"], "bitcoin_cash", true);
    validateAddrs(["ltc1q3e4eh3lldvx97zg6d74x4ns6v5a4j4hwwqycwv"], "litecoin", true);
    validateAddrs(["Xh13o3cWixDBYJMGuJmFX17TZb9guXcBik"], "dash", true);
    validateAddrs(["MFYvHZcZ35typC4k2XyvRVooCDZxnoDS4B"], "qtum", true);
    validateAddrs(["t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8"], "zcash", true);
    validateAddrs(["t3PU1j7YW3fJ67jUbkGhSRto8qK2qXCUiW3"], "zcash", true);
    // zcash_regtest reuses zcash's own (mainnet) version bytes -- see crypto/factory.ts.
    validateAddrs(["t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8"], "zcash_regtest", true);
    validateAddrs(["t3PU1j7YW3fJ67jUbkGhSRto8qK2qXCUiW3"], "zcash_regtest", true);
    validateAddrs(["AYRf8r4SJhmfaEwmWvY8ujmrepbrWyenFr"], "bitcoin_gold", true);
    validateAddrs(["D8cMCRimfjwQ9E8jJvgUswt18WnZbCUAaW"], "dogecoin", true);
    validateAddrs(["dgb1q7zjgqa23xzf602ljfrc94248a9u27xml08nhct"], "digibyte", true);
    validateAddrs(["REnTkuvjsmfshAZ3vukYfuS3ZGvfUatqFc"], "komodo", true);
    validateAddrs(["Dso59DoPRkfATcZgHGgfh9mpku7taw9srAv"], "decred", true);
    validateAddrs(["Dcck4QrFF5wuLzQpwxb5evhSRD7ZTsJZwuh"], "decred", true);

    validateAddrs(
      ["bitcoincash:qzl0x0982hy9xrh99wdnejx4eecdn02jv58as5p599"],
      "bitcoin_cash",
      false,
    );
    validateAddrs(["ltc1q3e4eh3lldvx97zg6d74x4ns6v5a4j4hwwqycww"], "litecoin", false);
    validateAddrs(["Xh13o3cWixDBYJMGuJmFX17TZb9guXcBii"], "dash", false);
    validateAddrs(["MFYvHZcZ35typC4k2XyvRVooCDZxnoDS44"], "qtum", false);
    validateAddrs(["t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKtyy"], "zcash", false);
    validateAddrs(["t3PU1j7YW3fJ67jUbkGySRto8qK2qXCUiW3"], "zcash", false);
    validateAddrs(["t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKtyy"], "zcash_regtest", false);
    validateAddrs(["t3PU1j7YW3fJ67jUbkGySRto8qK2qXCUiW3"], "zcash_regtest", false);
    validateAddrs(["AYRf8r4SJhmfaEwmWvY8ujmrepbrWyenFF"], "bitcoin_gold", false);
    validateAddrs(["D8cMCRimfjwQ9E8jJvgUswt18WnZbCUAaa"], "dogecoin", false);
    validateAddrs(["dgb1q7zjgqa23xzf602ljfrc94248a9u27xml08nhcc"], "digibyte", false);
    validateAddrs(["REnTkuvjsmfshAZ3vukYfuS3ZGvfUatqFF"], "komodo", false);
    validateAddrs(["Dso59DoPRkfATcZgHGgff9mpku7taw9srAv"], "decred", false);
    validateAddrs(["Dcck4QrFF5wuLQzpwxb5evhSRD7ZTsJZwuh"], "decred", false);
  });
});

describe("bitcoin_signet addresses", () => {
  it("accepts the testnet address formats", () => {
    validateAddrs(
      [
        "mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV", // P2PKH
        "tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7", // P2WSH
        "tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c", // P2TR
      ],
      "bitcoin_signet",
      true,
    );
  });

  it("refuses mainnet addresses", () => {
    validateAddrs(
      [
        "BC1QW508D6QEJXTDG4Y5R3ZARVARY0C5XW7KV8F3T4",
        "bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0",
      ],
      "bitcoin_signet",
      false,
    );
  });

  it.each([
    ["tb1pqqqqp399et2xygdj5xreqhjjvcmzhxw4aywxecjdzew6hylgvsesf3hn0c", true],
    ["tb1qrp33g0q5c5txsp9arysrx4k6zdkfs4nce4xj0gdcccefvpysxf3q0sl5k7", false],
    ["mkpZhYtJu2r87Js3pDiWJDmPte2NRZ8bJV", false],
    ["bc1p0xlxvlhemja6c4dqv22uapctqupfhlxm9h8z3k2e72q4k9hcz7vqzk5jj0", false],
    ["tb1pnotanaddress", false],
  ])("isTaprootAddress(%s) is %s", (address, expected) => {
    expect(utils.isTaprootAddress(address, "bitcoin_signet")).toBe(expected);
  });
});

describe("Unit tests for maxTxSize", () => {
  const btc = cryptoFactory("bitcoin_testnet");
  it("Empty tx non-segwit", () => {
    const s = utils.maxTxSizeCeil(0, [], false, btc, DerivationModes.LEGACY);
    expect(s).toEqual(10);
  });
  it("Empty tx segwit", () => {
    const s = utils.maxTxSizeCeil(0, [], false, btc, DerivationModes.NATIVE_SEGWIT);
    expect(s).toEqual(11);
  });
  it("1 p2wpkh input 1 p2wpkh output", () => {});

  const tr = "tb1pdedptfps5k6hmzars9ks93ejsujh28kw5dhe06gutt9svap40j8qql2dw2";
  const sh = "2Mv9bnjkBUr1GfCybJc7XmnJ5VG4SAT3shT";
  const pkh = "mkQiYQGCkCC7Wus3vfhfTDjgJzQK554evn";
  const wpkh = "tb1qhff3j7euu6t3lv8s5gsy9t5x82wuhfw5z863gj";
  const p2tr = DerivationModes.TAPROOT;
  const p2sh = DerivationModes.SEGWIT;
  const p2pkh = DerivationModes.LEGACY;
  const p2wpkh = DerivationModes.NATIVE_SEGWIT;

  test.each([
    // In 148 out 34
    [0, [], false, p2pkh, 10],
    [0, [], true, p2pkh, 44],
    [0, [btc.toOutputScript(pkh)], false, p2pkh, 44],
    [0, [btc.toOutputScript(pkh)], true, p2pkh, 78],
    [1, [btc.toOutputScript(pkh)], true, p2pkh, 226],
    [2, [btc.toOutputScript(pkh)], true, p2pkh, 374],
    [1, [btc.toOutputScript(wpkh)], true, p2pkh, 223],
    [1, [btc.toOutputScript(sh)], true, p2pkh, 224],
    [1, [btc.toOutputScript(tr)], true, p2pkh, 235],

    // In 68 out 31
    [0, [], false, p2wpkh, 11],
    [0, [], true, p2wpkh, 42],
    [1, [], false, p2wpkh, 79],
    [1, [], true, p2wpkh, 110],
    [2, [], true, p2wpkh, 178],

    // In 90 out 32, scriptSig 22
    [0, [], false, p2sh, 11],
    [0, [], true, p2sh, 43],
    [1, [], false, p2sh, 102],
    [1, [btc.toOutputScript(sh)], false, p2sh, 134],
    [2, [btc.toOutputScript(sh)], false, p2sh, 225], // before 224

    // Fixed 10.5 In 57.75 out 43
    [0, [], false, p2tr, 11],
    [0, [], true, p2tr, 54],
    [1, [], true, p2tr, Math.ceil(53.5 + 57.75 * 1)],
    [2, [], true, p2tr, Math.ceil(53.5 + 57.75 * 2)],
    [3, [], true, p2tr, Math.ceil(53.5 + 57.75 * 3)],

    // 0xfc=252 inputs
    [247, [], true, p2tr, Math.ceil(53.5 + 57.75 * 247)],
    [248, [], true, p2tr, Math.ceil(53.5 + 57.75 * 248)],
    [249, [], true, p2tr, Math.ceil(53.5 + 57.75 * 249)],
    [250, [], true, p2tr, Math.ceil(53.5 + 57.75 * 250)],
    [251, [], true, p2tr, Math.ceil(53.5 + 57.75 * 251)],
    [252, [], true, p2tr, Math.ceil(53.5 + 57.75 * 252)],
    // 0xfd=253 inputs will add 2 bytes for >= 0xfd
    [253, [], true, p2tr, Math.ceil(53.5 + 57.75 * 253 + 2)],
    [256 * 256 - 1, [], true, p2tr, Math.ceil(53.5 + 57.75 * (256 * 256 - 1) + 2)],
    // 0xffff inputs will add 4 bytes
    [256 * 256, [], true, p2tr, Math.ceil(53.5 + 57.75 * (256 * 256) + 4)],

    [1, [btc.toOutputScript(pkh)], false, p2wpkh, 113],
    [1, [btc.toOutputScript(pkh)], false, p2pkh, 192],
    // NOTE: [1, [btc.toOutputScript(pkh)], false, p2tr, 102], // 103 overestimating by one, expected as a buffer for optional byte
    [1, [btc.toOutputScript(sh)], false, p2sh, 134], // before 133
    [1, [btc.toOutputScript(wpkh)], false, p2sh, 133], // before 132

    // test address with witness version 16 and witness program [0x01, 0x02] => tb1sqypqyuzpgh
    [
      2,
      [tr, sh, pkh, wpkh, "tb1sqypqyuzpgh"].map(addr => btc.toOutputScript(addr)),
      false,
      p2wpkh,
      Math.ceil(10.5 + 68 * 2 + 43 + 32 + 34 + 31 + 13),
    ],
  ])("%i, %s, %s, %s => %i", (inputCount, outputScripts, useChange, derivationMode, exp) => {
    const s = utils.maxTxSizeCeil(inputCount, outputScripts, useChange, btc, derivationMode);

    expect(s).toEqual(exp);
  });
});

describe("getIncrementalFeeFloorSatVb", () => {
  it("returns at least 1 sat/vB when explorer has no getNetwork", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb({});
    expect(result.toNumber()).toBe(1);
  });

  it("when original rate not provided, returns 1 sat/vB without explorer", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb(undefined);
    expect(result.toNumber()).toBe(1);
  });

  it("uses 10% bump when 10% > 1 sat/vB (e.g. 15 sat/vB → bump 2)", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb({}, new BigNumber(15));
    expect(result.toNumber()).toBe(2);
  });

  it("uses 1 sat/vB when 10% <= 1 (e.g. 5 sat/vB → 10% = 0.5 → bump 1)", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb({}, new BigNumber(5));
    expect(result.toNumber()).toBe(1);
  });

  it("uses 1 sat/vB when 10% equals 1 (e.g. 10 sat/vB → 10% = 1 → bump 1)", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb({}, new BigNumber(10));
    expect(result.toNumber()).toBe(1);
  });

  it("ceil(10%) for 14 sat/vB gives bump 2", async () => {
    const result = await utils.getIncrementalFeeFloorSatVb({}, new BigNumber(14));
    expect(result.toNumber()).toBe(2);
  });

  it("returns max(relay incremental, rule bump) when explorer provides incremental_fee", async () => {
    // 15 sat/vB → rule bump = 2. Relay 1 sat/vB → result = 2
    const explorerLow = {
      getNetwork: () => Promise.resolve({ incremental_fee: "0.00001000" }), // 1 sat/vB
    };
    const resultLow = await utils.getIncrementalFeeFloorSatVb(explorerLow, new BigNumber(15));
    expect(resultLow.toNumber()).toBe(2);

    // 5 sat/vB → rule bump = 1. Relay 3 sat/vB → result = 3
    const explorerHigh = {
      getNetwork: () => Promise.resolve({ incremental_fee: "0.00003000" }), // 3 sat/vB
    };
    const resultHigh = await utils.getIncrementalFeeFloorSatVb(explorerHigh, new BigNumber(5));
    expect(resultHigh.toNumber()).toBe(3);
  });

  it("on explorer error returns rule bump (or 1)", async () => {
    const failingExplorer = {
      getNetwork: () => Promise.reject(new Error("network error")),
    };
    const result = await utils.getIncrementalFeeFloorSatVb(failingExplorer, new BigNumber(15));
    expect(result.toNumber()).toBe(2);
  });

  it("when explorer has no incremental_fee returns rule bump", async () => {
    const explorer = {
      getNetwork: () => Promise.resolve({}), // no incremental_fee
    };
    const result = await utils.getIncrementalFeeFloorSatVb(explorer, new BigNumber(20));
    expect(result.toNumber()).toBe(2); // ceil(20*0.1) = 2
  });
});

describe("scriptToAddress", () => {
  const bitcoinTestnet = {
    network: {
      bech32: "tb",
      pubKeyHash: 0x6f,
      scriptHash: 0xc4,
    },
  };

  it("decodes P2TR (Taproot) output script to bech32m address", () => {
    // P2TR script: OP_1 (0x51) OP_PUSH32 (0x20) <32-byte pubkey>
    const pubkey = Buffer.alloc(32, 0xab);
    const script = Buffer.concat([Buffer.from([0x51, 0x20]), pubkey]);
    expect(script.length).toBe(34);

    const address = utils.scriptToAddress(script, bitcoinTestnet as any);
    expect(address).toMatch(/^tb1p/);
    expect(address.length).toBeGreaterThan(50);
  });

  it("decodes P2WPKH script via bitcoinjs-lib when not P2TR", () => {
    // P2WPKH: OP_0 OP_PUSH20 <20-byte hash>
    const script = Buffer.concat([Buffer.from([0x00, 0x14]), Buffer.alloc(20, 1)]);
    const address = utils.scriptToAddress(script, bitcoinTestnet as any);
    expect(address).toMatch(/^tb1q/);
  });
});

describe("zcash_testnet addresses", () => {
  const hash = Buffer.alloc(20, 0x2a);
  const p2pkh = bs58check.encode(Buffer.concat([Buffer.from([0x1d, 0x25]), hash]));
  const p2sh = bs58check.encode(Buffer.concat([Buffer.from([0x1c, 0xba]), hash]));
  const mainnetP2pkh = bs58check.encode(Buffer.concat([Buffer.from([0x1c, 0xb8]), hash]));
  const mainnetP2sh = bs58check.encode(Buffer.concat([Buffer.from([0x1c, 0xbd]), hash]));
  const flipLast = (address: string) => address.slice(0, -1) + (address.endsWith("a") ? "b" : "a");

  it("encodes the testnet version bytes as tm and t2", () => {
    expect(p2pkh.startsWith("tm")).toBe(true);
    expect(p2sh.startsWith("t2")).toBe(true);
  });

  it("validates tm and t2 addresses for zcash_testnet", () => {
    validateAddrs([p2pkh, p2sh], "zcash_testnet", true);
  });

  it("rejects a tm or t2 address with a bad checksum", () => {
    validateAddrs([flipLast(p2pkh), flipLast(p2sh)], "zcash_testnet", false);
  });

  it("rejects mainnet addresses for zcash_testnet and testnet addresses for zcash", () => {
    validateAddrs([mainnetP2pkh, mainnetP2sh], "zcash_testnet", false);
    validateAddrs([p2pkh, p2sh], "zcash", false);
    validateAddrs([p2pkh, p2sh], "zcash_regtest", false);
  });

  it("turns a tm and a t2 address into p2pkh and p2sh scripts carrying the same hash", () => {
    const crypto = cryptoFactory("zcash_testnet");
    const p2pkhScript = crypto.toOutputScript(p2pkh);
    const p2shScript = crypto.toOutputScript(p2sh);

    // OP_DUP OP_HASH160 <20> hash OP_EQUALVERIFY OP_CHECKSIG
    expect(p2pkhScript.toString("hex")).toBe(`76a914${hash.toString("hex")}88ac`);
    // OP_HASH160 <20> hash OP_EQUAL
    expect(p2shScript.toString("hex")).toBe(`a914${hash.toString("hex")}87`);
  });

  it("derives a tm address from a testnet xpub", async () => {
    const payload = Buffer.concat([
      Buffer.from([0x04, 0x35, 0x87, 0xcf]), // testnet xpub version
      Buffer.alloc(9), // depth, parent fingerprint, child index
      Buffer.alloc(32, 0x11), // chain code
      Buffer.from("0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798", "hex"),
    ]);
    const xpub = bs58check.encode(payload);

    const address = await cryptoFactory("zcash_testnet").getAddress(
      DerivationModes.LEGACY,
      xpub,
      0,
      0,
    );

    expect(address.startsWith("tm")).toBe(true);
    expect(utils.isValidAddress(address, "zcash_testnet")).toBe(true);
  });
});

describe("derivationModeFromPath", () => {
  it.each([
    ["44'/0'", DerivationModes.LEGACY],
    ["49'/2'/0'/0/0", DerivationModes.SEGWIT],
    ["84'/0'/3'/1/7", DerivationModes.NATIVE_SEGWIT],
    ["86'/1'", DerivationModes.TAPROOT],
    ["m/84'/0'/0'/0/0", DerivationModes.NATIVE_SEGWIT],
    ["86h/0h/0h/0/0", DerivationModes.TAPROOT],
    ["49H/0H", DerivationModes.SEGWIT],
  ])("reads the script type of %s from its purpose", (path, derivationMode) => {
    expect(utils.derivationModeFromPath(path)).toBe(derivationMode);
  });

  it.each(["1'/0'", "", "m/"])("falls back to legacy on the unknown purpose of %j", path => {
    expect(utils.derivationModeFromPath(path)).toBe(DerivationModes.LEGACY);
  });
});
