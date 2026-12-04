import { createTransaction } from "./createTransaction";

describe("createTransaction", () => {
  it("starts a send with no fee, which prepareTransaction fills from the config", () => {
    const transaction = createTransaction({} as never);

    expect(transaction.type).toBe("send");
    expect(transaction.fees.toString()).toBe("0");
  });
});
