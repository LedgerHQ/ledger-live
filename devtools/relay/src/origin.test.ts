import { isAllowedOrigin } from "./origin.ts";

describe("isAllowedOrigin", () => {
  it.each([
    { client: "the CLI", origin: undefined },
    { client: "local web-tools", origin: "http://localhost:3000" },
    { client: "deployed web-tools", origin: "https://web-tools.ledgerlabs.net" },
    { client: "a mobile app", origin: "http://127.0.0.1:9090" },
    { client: "an IPv6 page", origin: "http://[::1]:3000" },
  ])("GIVEN $client, WHEN it connects from $origin, THEN it should be allowed", ({ origin }) => {
    // GIVEN / WHEN / THEN
    expect(isAllowedOrigin(origin)).toBe(true);
  });

  it.each([
    { origin: "https://evil.example" },
    { origin: "http://localhost.evil.example" },
    { origin: "https://127.0.0.1.evil.example" },
    { origin: "https://web-tools.ledgerlabs.net.evil.example" },
    { origin: "https://other.ledgerlabs.net" },
    { origin: "http://web-tools.ledgerlabs.net" },
    { origin: "null" },
    { origin: "" },
  ])("GIVEN a foreign page, WHEN it connects from '$origin', THEN it should be refused", input => {
    // GIVEN / WHEN / THEN
    expect(isAllowedOrigin(input.origin)).toBe(false);
  });

  it("GIVEN an allowed origin, WHEN pages connect, THEN it should allow that exact origin only", () => {
    // GIVEN
    const allowedOrigins = ["https://tools.example"];

    // WHEN / THEN
    expect(isAllowedOrigin("https://tools.example", allowedOrigins)).toBe(true);
    expect(isAllowedOrigin("https://other.tools.example", allowedOrigins)).toBe(false);
  });
});
