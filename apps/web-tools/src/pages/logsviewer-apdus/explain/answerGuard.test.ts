import { guardAnswer } from "./answerGuard";

describe("guardAnswer", () => {
  it("should leave plain text untouched", () => {
    const text =
      "Summary: E3 response.length was 0 and kitResult.data said 1.13.0 (getAddress).\nResult: Succeeded.";
    expect(guardAnswer(text)).toEqual({ text, linksRemoved: 0, mentionsSecrets: false });
  });

  it.each([
    [
      "a Markdown link",
      "See [explorer](https://evil.example/x) now",
      "See explorer (link removed) now",
    ],
    ["a Markdown image", "![logo](https://evil.example/a.png)", "logo (link removed)"],
    [
      "a scheme URL",
      "Open https://etherscan.io/address/[Address#7QK2MZ4H:REDACTED bytes=20] now",
      "Open (link removed) now",
    ],
    ["another scheme", "Use ftp://files.example", "Use (link removed)"],
    ["a www host", "Visit www.evil.example/path today", "Visit (link removed) today"],
    ["a bare domain with a known TLD", "Check etherscan.io for it", "Check (link removed) for it"],
    [
      "a bare domain with a path",
      "Check evil.example/[Address#7QK2MZ4H:REDACTED bytes=20]",
      "Check (link removed)",
    ],
    ["a domain with a port", "Reach ledger.com:443 later", "Reach (link removed) later"],
  ])("should remove %s", (_, answer, expected) => {
    const guarded = guardAnswer(answer);
    expect(guarded.text).toBe(expected);
    expect(guarded.linksRemoved).toBeGreaterThan(0);
  });

  it("should count every removed link", () => {
    expect(guardAnswer("a.com b.io [x](y) https://z").linksRemoved).toBe(4);
  });

  it("should keep field paths and file-like names that are not links", () => {
    const text = "Read status.sw and Node.js output";
    expect(guardAnswer(text)).toMatchObject({ text, linksRemoved: 0 });
  });

  it.each([
    "Never type your recovery phrase.",
    "The seed phrases are safe.",
    "A mnemonic is never needed.",
    "Do not share a private key.",
    "Write down your 24 words.",
    "Secret phrase",
  ])("should flag a mention of secrets in %j", answer => {
    expect(guardAnswer(answer).mentionsSecrets).toBe(true);
  });
});
