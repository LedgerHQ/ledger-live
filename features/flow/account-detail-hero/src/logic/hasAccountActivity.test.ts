import { hasAccountActivity, hasAccountDataActivity } from "./hasAccountActivity";

const zero = { isZero: () => true };
const funded = { isZero: () => false };

describe("hasAccountActivity", () => {
  const idle = { operations: [], pendingOperations: [], operationsCount: 0, balance: zero };

  it("is false for an account with no operation and no balance", () => {
    expect(hasAccountActivity(idle)).toBe(false);
  });

  it.each([
    ["an operation", { operations: [{}] }],
    ["a pending operation", { pendingOperations: [{}] }],
    ["an operation count", { operationsCount: 3 }],
    ["a balance", { balance: funded }],
  ])("is true for %s", (_, overrides) => {
    expect(hasAccountActivity({ ...idle, ...overrides })).toBe(true);
  });

  it("is true when a token account has activity", () => {
    expect(hasAccountActivity({ ...idle, subAccounts: [{ ...idle, balance: funded }] })).toBe(true);
  });
});

describe("hasAccountDataActivity", () => {
  const idle = { used: false, balances: [{ balance: "0" }], operations: [], operationsTotal: 0 };

  it("is undefined until the account status and the balances have answered", () => {
    expect(hasAccountDataActivity({ ...idle, used: undefined })).toBeUndefined();
    expect(hasAccountDataActivity({ ...idle, balances: undefined })).toBeUndefined();
  });

  it("is false for an unused account with no funds and no operation", () => {
    expect(hasAccountDataActivity(idle)).toBe(false);
  });

  it.each([
    ["it was used", { used: true }],
    ["any asset holds funds", { balances: [{ balance: "0" }, { balance: "5" }] }],
    ["an operation is loaded", { operations: [{}] }],
    ["the source counts operations it did not load", { operationsTotal: 4 }],
  ])("is true when %s", (_, overrides) => {
    expect(hasAccountDataActivity({ ...idle, ...overrides })).toBe(true);
  });

  it("does not wait for the operations to decide an account that was used", () => {
    expect(
      hasAccountDataActivity({
        ...idle,
        used: true,
        operations: undefined,
        operationsTotal: undefined,
      }),
    ).toBe(true);
  });
});
