import { HistoryPrunedError } from "@ledgerhq/coin-module-framework/errors";
import { rethrowHistoryPruned, toHistoryPrunedError } from "./historyPruned";

describe("toHistoryPrunedError", () => {
  it("converts a percent-encoded Sui gRPC-web OUT_OF_RANGE error with checkpoint height", () => {
    const rpcError = Object.assign(
      new Error(
        "requested%20data%20below%20earliest%20available;%20lowest%20available%20checkpoint%20is%20409604524",
      ),
      { name: "RpcError", code: "OUT_OF_RANGE" },
    );

    const mapped = toHistoryPrunedError(rpcError);

    expect(mapped).toBeInstanceOf(HistoryPrunedError);
    expect(mapped?.name).toBe("HistoryPrunedError");
    expect(mapped?.statusCode).toBe(410);
    expect(mapped?.code).toBe("HISTORY_PRUNED");
    expect(mapped?.message).toBe(
      "requested data below earliest available; lowest available checkpoint is 409604524",
    );
    expect(mapped?.details).toEqual({ lowestAvailableHeight: 409604524 });
    expect(mapped).toHaveProperty("cause", rpcError);
  });

  it("converts a plain (already decoded) pruned-history message", () => {
    const error = new Error(
      "requested data below earliest available; lowest available checkpoint is 404332001",
    );

    const mapped = toHistoryPrunedError(error);

    expect(mapped?.details).toEqual({ lowestAvailableHeight: 404332001 });
    expect(mapped?.message).toBe(
      "requested data below earliest available; lowest available checkpoint is 404332001",
    );
  });

  it("falls back to the x-sui-lowest-available-checkpoint gRPC metadata header when absent from message", () => {
    const rpcError = Object.assign(new Error("requested%20data%20below%20earliest%20available"), {
      name: "RpcError",
      code: "OUT_OF_RANGE",
      meta: { "x-sui-lowest-available-checkpoint": "409604524" },
    });

    const mapped = toHistoryPrunedError(rpcError);

    expect(mapped?.details).toEqual({ lowestAvailableHeight: 409604524 });
  });

  it("omits lowestAvailableHeight when the node does not provide a checkpoint", () => {
    const error = new Error("requested data below earliest available");

    const mapped = toHistoryPrunedError(error);

    expect(mapped).toBeInstanceOf(HistoryPrunedError);
    expect(mapped?.details).toEqual({});
    expect(mapped?.details).not.toHaveProperty("lowestAvailableHeight");
  });

  it("tolerates malformed percent sequences without throwing URIError", () => {
    const error = new Error("100% requested data below earliest available");

    const mapped = toHistoryPrunedError(error);

    expect(mapped).toBeInstanceOf(HistoryPrunedError);
    expect(mapped?.message).toBe("100% requested data below earliest available");
  });

  it("returns undefined for unrelated errors and non-errors", () => {
    expect(toHistoryPrunedError(new Error("connection reset"))).toBeUndefined();
    expect(toHistoryPrunedError("below earliest available")).toBeUndefined();
    expect(toHistoryPrunedError(null)).toBeUndefined();
  });

  it("does not re-wrap an existing HistoryPrunedError", () => {
    const existing = new HistoryPrunedError("already pruned", { lowestAvailableHeight: 100 });
    expect(toHistoryPrunedError(existing)).toBeUndefined();
    expect(() => rethrowHistoryPruned(existing)).toThrow(existing);
  });
});
