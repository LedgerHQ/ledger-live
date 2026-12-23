import {
  NATIVE_STAKE_POSITION_INPUT_KEY,
  NATIVE_STAKE_POSITION_INPUT_VALUE,
} from "@features/flow-stake-position";
import { buildEarnGoToURL, withInputsInGoToURL } from "./buildEarnGoToURL";

describe("buildEarnGoToURL", () => {
  it("merges init params into the dapp URL, preserving existing query params", () => {
    const result = buildEarnGoToURL("https://dapp.test/stake?foo=1", {
      intent: "deposit",
      uiVersion: "v4",
    });

    const url = new URL(result);
    expect(url.origin + url.pathname).toBe("https://dapp.test/stake");
    expect(url.searchParams.get("foo")).toBe("1");
    expect(url.searchParams.get("intent")).toBe("deposit");
    expect(url.searchParams.get("uiVersion")).toBe("v4");
  });

  it("skips undefined params", () => {
    const result = buildEarnGoToURL("https://dapp.test/stake", {
      intent: "deposit",
      accountId: undefined,
    });

    const url = new URL(result);
    expect(url.searchParams.get("intent")).toBe("deposit");
    expect(url.searchParams.has("accountId")).toBe(false);
  });

  it("overwrites an existing param with the merged value", () => {
    const result = buildEarnGoToURL("https://dapp.test/stake?intent=stale", { intent: "withdraw" });

    expect(new URL(result).searchParams.get("intent")).toBe("withdraw");
  });

  it("drops a stake position capability that the dapp URL already carries", () => {
    const result = buildEarnGoToURL(
      `https://dapp.test/stake?foo=1&${NATIVE_STAKE_POSITION_INPUT_KEY}=true`,
      { intent: "deposit" },
    );

    const url = new URL(result);
    expect(url.searchParams.has(NATIVE_STAKE_POSITION_INPUT_KEY)).toBe(false);
    expect(url.searchParams.get("foo")).toBe("1");
    expect(url.searchParams.get("intent")).toBe("deposit");
  });

  it("lets the host params grant the capability over a value in the dapp URL", () => {
    const result = buildEarnGoToURL(
      `https://dapp.test/stake?${NATIVE_STAKE_POSITION_INPUT_KEY}=false`,
      { [NATIVE_STAKE_POSITION_INPUT_KEY]: NATIVE_STAKE_POSITION_INPUT_VALUE },
    );

    expect(new URL(result).searchParams.get(NATIVE_STAKE_POSITION_INPUT_KEY)).toBe(
      NATIVE_STAKE_POSITION_INPUT_VALUE,
    );
  });

  it("returns the original string when the URL cannot be parsed", () => {
    expect(buildEarnGoToURL("not a url", { intent: "deposit" })).toBe("not a url");
  });
});

describe("withInputsInGoToURL", () => {
  it("should carry every input on the goToURL, over the values it was built with", () => {
    const { goToURL } = withInputsInGoToURL({
      goToURL: "https://dapp.test/stake?foo=1&uiVersion=v1",
      uiVersion: "v4",
      lw40enabled: "true",
    });

    expect(goToURL).toBe("https://dapp.test/stake?foo=1&uiVersion=v4&lw40enabled=true");
  });

  it("should keep a granted stake position capability on the goToURL", () => {
    const { goToURL } = withInputsInGoToURL({
      goToURL: "https://dapp.test/stake",
      [NATIVE_STAKE_POSITION_INPUT_KEY]: NATIVE_STAKE_POSITION_INPUT_VALUE,
    });

    expect(new URL(goToURL ?? "").searchParams.get(NATIVE_STAKE_POSITION_INPUT_KEY)).toBe(
      NATIVE_STAKE_POSITION_INPUT_VALUE,
    );
  });

  it("should leave inputs without a goToURL untouched", () => {
    const inputs = { goToURL: undefined, uiVersion: "v4" };

    expect(withInputsInGoToURL(inputs)).toBe(inputs);
  });
});
