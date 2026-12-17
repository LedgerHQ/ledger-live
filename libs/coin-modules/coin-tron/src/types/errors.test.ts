import { TronBroadcastError } from "./errors";

test("TronBroadcastError carries its name and the node's code", () => {
  const err = new TronBroadcastError("refused", { code: "SIGERROR" });
  expect(err.name).toBe("TronBroadcastError");
  expect(err.code).toBe("SIGERROR");
  expect(err).toBeInstanceOf(Error);
});
