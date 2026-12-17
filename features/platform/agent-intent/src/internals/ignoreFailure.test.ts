import { ignoreFailure } from "./ignoreFailure";

describe("ignoreFailure", () => {
  it("should wait for the write", async () => {
    const order: string[] = [];

    await ignoreFailure(async () => {
      await Promise.resolve();
      order.push("written");
    });

    expect(order).toEqual(["written"]);
  });

  it("should ignore a write that rejects", async () => {
    await expect(ignoreFailure(() => Promise.reject(new Error("store")))).resolves.toBeUndefined();
  });

  it("should ignore a store that throws before returning a promise", async () => {
    await expect(
      ignoreFailure(() => {
        throw new Error("store");
      }),
    ).resolves.toBeUndefined();
  });
});
