import { writeClipboard } from "./writeClipboard";

describe("writeClipboard", () => {
  it("should write the text and report success", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    await expect(writeClipboard("redacted", { writeText })).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith("redacted");
  });

  it("should report a refused write as a failure", async () => {
    const writeText = jest.fn().mockRejectedValue(new Error("denied"));
    await expect(writeClipboard("redacted", { writeText })).resolves.toBe(false);
  });

  it("should report a missing clipboard API as a failure", async () => {
    expect(navigator.clipboard).toBeUndefined();
    await expect(writeClipboard("redacted")).resolves.toBe(false);
  });

  it("should use navigator.clipboard by default", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    try {
      await expect(writeClipboard("redacted")).resolves.toBe(true);
      expect(writeText).toHaveBeenCalledWith("redacted");
    } finally {
      Reflect.deleteProperty(navigator, "clipboard");
    }
  });
});
