import { EVM_INJECTED_JAVASCRIPT, getDappInjectedJavaScript } from "./dappInject";

describe("getDappInjectedJavaScript", () => {
  it("returns the EVM provider injection script for evm", () => {
    expect(getDappInjectedJavaScript("evm")).toBe(EVM_INJECTED_JAVASCRIPT);
  });

  it("returns undefined when no provider is configured", () => {
    expect(getDappInjectedJavaScript(undefined)).toBeUndefined();
  });

  it("returns undefined for providers without an injected script yet", () => {
    expect(getDappInjectedJavaScript("solana")).toBeUndefined();
  });
});
