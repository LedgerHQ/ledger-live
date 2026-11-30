/**
 * POC: the generic framework's real signOperation, driven by coin-zcash's
 * CoinModuleApi and a Zcash signer adapter. Only the craft step and the native
 * engine are stubbed (craftTransaction belongs to a later step of the POC).
 */
import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { toArray } from "rxjs/operators";
import { withDefaults } from "@ledgerhq/coin-module-framework/api/index";
import { createApi } from "@ledgerhq/coin-zcash/api/index";
import { encodeCraftedTransaction } from "@ledgerhq/coin-zcash/logic/craftedTransaction";
import { signCraftedTransaction } from "@ledgerhq/coin-zcash/bridge/signCraftedTransaction";
import { genericSignOperation } from "../../bridge/generic-coin-framework/signOperation";
import { getCoinModuleApi } from "../../bridge/generic-coin-framework/api";
import { getBridgeApi } from "../../bridge/generic-coin-framework/bridge";

jest.mock("../../bridge/generic-coin-framework/api", () => ({ getCoinModuleApi: jest.fn() }));
jest.mock("../../bridge/generic-coin-framework/bridge", () => ({ getBridgeApi: jest.fn() }));
jest.mock("../../bridge/generic-coin-framework/api/context", () => ({
  buildContext: () => ({
    config: async () => ({ zaino: { url: "https://zaino.test.invalid" }, explorer: { url: "x" } }),
    logger: () => {},
  }),
}));

const finalizeTransaction = jest.fn();
jest.mock("@ledgerhq/coin-zcash/network/ZCash", () => ({
  createZCashClient: () => ({ finalizeTransaction }),
}));

const bytes = (byte: number, n: number) => new Uint8Array(n).fill(byte);
const pczt = "50435a54" + "00".repeat(40);
const pcztTransaction = { orchardBundle: { valueBalance: -5n, anchor: bytes(1, 32) } } as never;

describe("generic signOperation on Zcash (POC)", () => {
  it("crafts, signs once on the device, and finalizes the PCZT with every signature", async () => {
    finalizeTransaction.mockResolvedValue({ txid: "dd".repeat(32), txHex: "05ee" });
    const api = createApi("zcash");
    const craftTransaction = jest
      .fn()
      .mockResolvedValue({ transaction: encodeCraftedTransaction({ pczt, pcztTransaction }) });
    (getCoinModuleApi as jest.Mock).mockResolvedValue(withDefaults({ ...api, craftTransaction }));
    (getBridgeApi as jest.Mock).mockResolvedValue({});

    const device = {
      orchard: [{ spendAuthSig: bytes(0xa1, 64) }],
      transparentInputSigs: [bytes(0x30, 71)],
      ironwood: [{ spendAuthSig: bytes(0xf1, 64) }],
    };
    const signPcztTransaction = jest.fn().mockResolvedValue(device);
    const signer = {
      getAddress: jest.fn().mockResolvedValue({ publicKey: "02" + "ab".repeat(32) }),
      signTransaction: (_path: string, unsigned: string) =>
        signCraftedTransaction({ signPcztTransaction }, unsigned),
    };
    const signerContext = jest.fn((_deviceId, fn) => fn(signer));

    const account = {
      id: "js:2:zcash:xpub:",
      freshAddress: "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F",
      freshAddressPath: "44'/133'/0'/0/0",
      currency: { id: "zcash", family: "zcash", units: [{ code: "ZEC", magnitude: 8 }] },
      pendingOperations: [],
    } as never;
    const transaction = {
      family: "zcash",
      amount: new BigNumber(10_000),
      fees: new BigNumber(10_000),
      recipient: "t1XVXWCvpMgBvUaed4XDqWtgQgJSu1Ghz7F",
    } as never;

    const events = await lastValueFrom(
      genericSignOperation(
        "zcash",
        "local",
      )(signerContext as never)({
        account,
        transaction,
        deviceId: "",
      }).pipe(toArray()),
    );

    expect(events.map(e => e.type)).toEqual([
      "device-signature-requested",
      "device-signature-granted",
      "signed",
    ]);
    expect(signPcztTransaction).toHaveBeenCalledWith(pcztTransaction);
    expect(finalizeTransaction).toHaveBeenCalledWith({
      pczt,
      orchardSignatures: ["a1".repeat(64)],
      transparentSignatures: ["30".repeat(71)],
      ironwoodSignatures: ["f1".repeat(64)],
    });
    const signed = events[2] as { signedOperation: { signature: string } };
    expect(signed.signedOperation.signature).toBe("05ee");
  });
});
