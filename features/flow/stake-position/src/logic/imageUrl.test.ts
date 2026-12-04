import { toHttpsImageUrl } from "./imageUrl";

describe("toHttpsImageUrl", () => {
  it("should keep an https URL", () => {
    expect(toHttpsImageUrl("https://example.com/validators/logo.png")).toBe(
      "https://example.com/validators/logo.png",
    );
  });

  it("should keep the path, the query and the port of an https URL", () => {
    expect(toHttpsImageUrl("https://cdn.example.com:8443/logo.png?size=64&v=2")).toBe(
      "https://cdn.example.com:8443/logo.png?size=64&v=2",
    );
  });

  it("should accept the scheme in any letter case", () => {
    expect(toHttpsImageUrl("HTTPS://example.com/logo.png")).toBe("https://example.com/logo.png");
  });

  it("should give no image without a URL", () => {
    expect(toHttpsImageUrl(undefined)).toBeUndefined();
  });

  it.each([
    ["an http URL", "http://example.com/logo.png"],
    ["a javascript URL", "javascript:alert(1)"],
    ["a data URL", "data:image/png;base64,iVBORw0KGgo="],
    ["a blob URL", "blob:https://example.com/0f2b6a4e"],
    ["a file URL", "file:///etc/passwd"],
    ["an ftp URL", "ftp://example.com/logo.png"],
    ["a protocol-relative URL", "//example.com/logo.png"],
    ["a relative URL", "/validators/logo.png"],
    ["a URL without a scheme", "example.com/logo.png"],
    ["an empty string", ""],
    ["a blank string", "   "],
    ["an unparseable URL", "https://"],
  ])("should give no image for %s", (_kind, value) => {
    expect(toHttpsImageUrl(value)).toBeUndefined();
  });

  it.each([
    ["a user", "https://user@example.com/logo.png"],
    ["a user and a password", "https://user:secret@example.com/logo.png"],
    ["a trusted looking host in the user", "https://trusted.example.com@attacker.example/logo.png"],
  ])("should give no image for an https URL with %s", (_kind, value) => {
    expect(toHttpsImageUrl(value)).toBeUndefined();
  });

  it("should give no image for an http URL that only contains https", () => {
    expect(
      toHttpsImageUrl("http://example.com/?next=https://example.com/logo.png"),
    ).toBeUndefined();
  });

  it("should handle a very long https URL without failing", () => {
    const veryLong = `https://example.com/${"a".repeat(100_000)}.png`;

    expect(toHttpsImageUrl(veryLong)).toBe(veryLong);
  });

  it("should give no image for a very long URL of another scheme", () => {
    expect(toHttpsImageUrl(`http://example.com/${"a".repeat(100_000)}.png`)).toBeUndefined();
  });
});
