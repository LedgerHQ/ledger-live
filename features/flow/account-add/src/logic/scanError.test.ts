import { errorName, scanErrorKind } from "./scanError";

const named = (name: string) => Object.assign(new Error(name), { name });
const coded = (message: string, code: string) => Object.assign(new Error(message), { code });

describe("scanErrorKind", () => {
  it.each([
    ["CurrencyRegionRestrictedError", "region-restricted"],
    ["UnsupportedDerivation", "unsupported-derivation"],
    ["UnknownDiscoveryCurrencyError", "unsupported-currency"],
    ["LedgerAPI5xx", "server"],
    ["NetworkDown", "network"],
  ])("maps an error named %s to %s", (name, kind) => {
    expect(scanErrorKind(named(name))).toBe(kind);
  });

  it("maps a provider SERVER_ERROR with an HTML body to server", () => {
    const raw = coded(
      'server response 500 (request={ }, info={ "responseBody": "<!DOCTYPE html>" }, code=SERVER_ERROR)',
      "SERVER_ERROR",
    );

    expect(scanErrorKind(raw)).toBe("server");
  });

  it("maps a 5xx server response without a code to server", () => {
    expect(scanErrorKind(new Error("bad gateway: server response 502"))).toBe("server");
  });

  it.each(["NETWORK_ERROR", "TIMEOUT"])("maps the %s code to network", code => {
    expect(scanErrorKind(coded("could not detect network", code))).toBe("network");
  });

  it("maps a plain object shaped like an error that lost its prototype", () => {
    expect(scanErrorKind({ name: "UnsupportedDerivation" })).toBe("unsupported-derivation");
  });

  it.each([new Error("boom"), "oops", null, undefined, 42, {}])("leaves %p as unknown", error => {
    expect(scanErrorKind(error)).toBe("unknown");
  });
});

describe("errorName", () => {
  it("reads the name of an error-like value", () => {
    expect(errorName({ name: "Anything" })).toBe("Anything");
  });

  it("reads no name from a value without one", () => {
    expect(errorName("text")).toBeUndefined();
    expect(errorName({ name: 1 })).toBeUndefined();
  });
});
