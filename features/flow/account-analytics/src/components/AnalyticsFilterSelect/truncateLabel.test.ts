import { truncateLabel } from "./truncateLabel";

describe("truncateLabel", () => {
  it("keeps a label that fits", () => {
    expect(truncateLabel("Bitcoin 1")).toBe("Bitcoin 1");
    expect(truncateLabel("1234567890123456")).toBe("1234567890123456");
  });

  it("cuts a long label to 16 characters including the ellipsis", () => {
    expect(truncateLabel("Savings Vault retirement")).toBe("Savings Vault r…");
  });

  it("does not split an emoji into an unpaired surrogate", () => {
    const truncated = truncateLabel("Savings Vault 🚀 retirement");

    expect(truncated).toBe("Savings Vault 🚀…");
    expect(truncated).not.toMatch(/[\ud800-\udbff](?![\udc00-\udfff])/);
  });
});
