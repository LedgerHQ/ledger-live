import BigNumber from "bignumber.js";
import { sameUtxoNetworkInfo, utxoNetworkInfoOf } from "./utxoFees";

const RATES = { fast: 30n, medium: 12n, slow: 3n };
const estimationAt = (speed: keyof typeof RATES) => ({
  value: 1_000n,
  parameters: { feePerByte: RATES[speed], relayFeePerByte: 1n, inputCount: 2 },
});

describe("utxoNetworkInfoOf", () => {
  it("gives one rate per speed, the medium one as default, and the relay floor", async () => {
    const info = await utxoNetworkInfoOf(async speed => estimationAt(speed), {
      speed: "fast",
      estimation: undefined,
    });

    expect(info?.feeItems.items.map(item => [item.speed, item.feePerByte.toFixed()])).toEqual([
      ["fast", "30"],
      ["medium", "12"],
      ["slow", "3"],
    ]);
    expect(info?.feeItems.defaultFeePerByte.toFixed()).toBe("12");
    expect(info?.relayFeePerByte.toFixed()).toBe("1");
  });

  it("reuses the estimate already made for the transaction's speed", async () => {
    const estimateAt = jest.fn(async (speed: keyof typeof RATES) => estimationAt(speed));

    await utxoNetworkInfoOf(estimateAt, { speed: "medium", estimation: estimationAt("medium") });

    expect(estimateAt.mock.calls.map(([speed]) => speed)).toEqual(["fast", "slow"]);
  });

  it("gives nothing when an estimate fails", async () => {
    const info = await utxoNetworkInfoOf(
      async speed => {
        if (speed === "slow") throw new Error("explorer down");
        return estimationAt(speed);
      },
      { speed: undefined, estimation: undefined },
    );

    expect(info).toBeUndefined();
  });

  it("gives nothing when an estimate has no rate", async () => {
    const info = await utxoNetworkInfoOf(async () => ({ value: 1_000n, parameters: {} }), {
      speed: undefined,
      estimation: undefined,
    });

    expect(info).toBeUndefined();
  });
});

describe("sameUtxoNetworkInfo", () => {
  it("tells equal rates from changed ones", async () => {
    const info = await utxoNetworkInfoOf(async speed => estimationAt(speed), {
      speed: undefined,
      estimation: undefined,
    });
    const changed = info && {
      ...info,
      relayFeePerByte: new BigNumber(2),
    };

    expect(sameUtxoNetworkInfo(info, info)).toBe(true);
    expect(sameUtxoNetworkInfo(changed, info)).toBe(false);
    expect(sameUtxoNetworkInfo(null, info)).toBe(false);
  });
});
