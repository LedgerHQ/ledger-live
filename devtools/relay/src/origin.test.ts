import { isAllowedOrigin, parseAllowedOrigins } from "./origin.ts";

describe("isAllowedOrigin", () => {
  it.each([
    { client: "the CLI", origin: undefined },
    { client: "local web-tools", origin: "http://localhost:3000" },
    { client: "deployed web-tools", origin: "https://web-tools.ledgerlabs.net" },
    { client: "web-tools on Vercel", origin: "https://live.ledger.tools" },
    { client: "a web-tools PR preview", origin: "https://web-tools-pr-27141.aws.sbx.ldg-tech.com" },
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
    { origin: "https://other-app.aws.sbx.ldg-tech.com" },
    { origin: "https://web-tools-pr-1.evil.aws.sbx.ldg-tech.com" },
    { origin: "https://web-tools-pr-1.aws.sbx.ldg-tech.com.evil.example" },
    { origin: "http://web-tools-pr-1.aws.sbx.ldg-tech.com" },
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

describe("parseAllowedOrigins", () => {
  it("GIVEN no --allow-origin option, WHEN it is parsed, THEN it should allow no extra origin", () => {
    // GIVEN
    const argv = ["node", "server.ts", "--quiet"];

    // WHEN
    const origins = parseAllowedOrigins(argv);

    // THEN
    expect(origins).toEqual([]);
  });

  it("GIVEN a URL with a path, WHEN it is parsed, THEN it should keep the origin only", () => {
    // GIVEN
    const argv = ["--allow-origin", "https://tools.example/some/path"];

    // WHEN
    const origins = parseAllowedOrigins(argv);

    // THEN
    expect(origins).toEqual(["https://tools.example"]);
  });

  it.each([[], ["not-a-url"], ["localhost:3000"], ["file:///page.html"], ["https://"]])(
    "GIVEN the invalid value '%s', WHEN it is parsed, THEN it should be refused",
    (...value) => {
      // GIVEN
      const argv = ["--allow-origin", ...value];

      // WHEN
      const origins = parseAllowedOrigins(argv);

      // THEN
      expect(origins).toBeUndefined();
    },
  );
});
