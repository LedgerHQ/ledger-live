import type { TransactionIntent } from "@ledgerhq/coin-module-framework/api/index";
import { type SuiCoinConfig, suiDefaults } from "../config";
import { makeResolvedContext } from "../test/context";
import { extractCoinTypeFromUnsignedTx } from "../test/testUtils";
import { toShortStructTag } from "../utils";
import { craftTransaction } from "./craftTransaction";

const config: SuiCoinConfig = {
  ...suiDefaults.sui,
  status: { type: "active" },
  features: { transport: "grpc" },
  ledgerClientVersion: "lld/2.124.0-dev",
};
const context = makeResolvedContext(config);

const SENDER = "0x33444cf803c690db96527cec67e3c9ab512596f4ba2d4eace43f0b4f716e0164";
const RECIPIENT = "0x33444cf803c690db96527cec67e3c9ab512596f4ba2d4eace43f0b4f716e0164";

// Skipped until re-validated live against the gRPC transport.
describe.skip("craftTransaction", () => {
  it("should craft a native SUI send transaction", async () => {
    const transactionIntent: TransactionIntent = {
      intentType: "transaction",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: BigInt(1000),
      type: "send",
      asset: { type: "native" },
    };

    const result = await craftTransaction(context, transactionIntent);

    expect(result).toEqual({ unsigned: expect.any(Uint8Array) });

    const resultCoinTypes = await extractCoinTypeFromUnsignedTx(result.unsigned);
    expect(resultCoinTypes?.map(toShortStructTag)).toEqual(
      expect.arrayContaining([expect.stringContaining("0x2::sui::SUI")]),
    );
  }, 15000);

  it("should craft a token send transaction", async () => {
    const coinType =
      "0x375f70cf2ae4c00bf37117d0c85a2c71545e6ee05c4a5c7d282cd66a4504b068::usdt::USDT";

    const transactionIntent: TransactionIntent = {
      intentType: "transaction",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: BigInt(1000),
      type: "send",
      asset: {
        type: "token",
        assetReference: coinType,
      },
    };

    const result = await craftTransaction(context, transactionIntent);

    expect(result).toEqual({ unsigned: expect.any(Uint8Array) });

    const resultCoinTypes = await extractCoinTypeFromUnsignedTx(result.unsigned);
    expect(resultCoinTypes).toEqual(expect.arrayContaining([expect.stringContaining("usdt")]));
  }, 15000);

  it("should craft a native SUI send transaction, returning serialized objects when requested", async () => {
    const transactionIntent: TransactionIntent = {
      intentType: "transaction",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: BigInt(1000),
      type: "send",
      asset: { type: "native" },
    };

    const result = await craftTransaction(context, transactionIntent, true);

    expect(result).toEqual({
      unsigned: expect.any(Uint8Array),
      objects: expect.arrayContaining([expect.any(Uint8Array)]),
    });
    expect(result.objects?.every(o => o instanceof Uint8Array)).toBe(true);

    const resultCoinTypes = await extractCoinTypeFromUnsignedTx(result.unsigned);
    expect(resultCoinTypes?.map(toShortStructTag)).toEqual(
      expect.arrayContaining([expect.stringContaining("0x2::sui::SUI")]),
    );
  }, 15000);

  it("should craft a token send transaction, returning serialized objects when requested", async () => {
    const coinType =
      "0x375f70cf2ae4c00bf37117d0c85a2c71545e6ee05c4a5c7d282cd66a4504b068::usdt::USDT";

    const transactionIntent: TransactionIntent = {
      intentType: "transaction",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: BigInt(1000),
      type: "send",
      asset: {
        type: "token",
        assetReference: coinType,
      },
    };

    const result = await craftTransaction(context, transactionIntent, true);

    expect(result).toEqual({
      unsigned: expect.any(Uint8Array),
      objects: expect.arrayContaining([expect.any(Uint8Array)]),
    });
    expect(result.objects?.every(o => o instanceof Uint8Array)).toBe(true);

    const resultCoinTypes = await extractCoinTypeFromUnsignedTx(result.unsigned);
    expect(resultCoinTypes).toEqual(expect.arrayContaining([expect.stringContaining("usdt")]));
  }, 15000);
});
