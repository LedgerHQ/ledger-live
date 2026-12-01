import { defersExitStatus } from "./exitStatus";

describe("defersExitStatus", () => {
  it("defers the exit of an unseeded device that completed", () => {
    expect(defersExitStatus("completed", { onboardedOnEntry: false })).toBe(true);
  });

  it("does not defer the exit of a seeded device", () => {
    expect(defersExitStatus("completed", { onboardedOnEntry: true })).toBe(false);
  });

  it("does not defer a quit", () => {
    expect(defersExitStatus("userQuit", { onboardedOnEntry: false })).toBe(false);
  });
});
