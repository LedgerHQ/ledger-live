import type { A4Options } from "@ledgerhq/account-module-framework";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getEnv } from "@shared/env";
import { a4OptionsOf } from "./a4";

jest.mock("@ledgerhq/live-config/LiveConfig", () => ({
  LiveConfig: { getValueByKey: jest.fn() },
}));

const remoteConfig = jest.mocked(LiveConfig.getValueByKey);
const context = {} as never;

function optionsOf(currencyId: string): A4Options {
  const options = a4OptionsOf(currencyId);
  if (!options) throw new Error(`no A4 options for ${currencyId}`);
  return options;
}

const modeOf = ({ mode }: A4Options, network = "ethereum") =>
  typeof mode === "function" ? mode(context, network) : mode;

describe("a4OptionsOf", () => {
  beforeEach(() => {
    remoteConfig.mockReset();
    remoteConfig.mockReturnValue({ chains: {} });
  });

  it("gives no options for a currency A4 does not serve", () => {
    expect(a4OptionsOf("not-a-chain")).toBeUndefined();
  });

  it.each([
    [{ enabled: true }, "enabled"],
    [{ enabled: true, registerOnly: true }, "enabled"],
    [{ registerOnly: true }, "registerOnly"],
    [{}, "off"],
  ])("follows a config changed after its creation to %p", async (entry, mode) => {
    const options = optionsOf("ethereum");
    expect(await modeOf(options)).toBe("off");

    remoteConfig.mockReturnValue({ chains: { ethereum: entry } });

    expect(await modeOf(options)).toBe(mode);
  });

  it("follows the environment and the retry count after its creation", () => {
    const options = optionsOf("ethereum");
    expect(options).toMatchObject({ baseUrl: getEnv("A4_URL_PRD"), maxDcRoamRetries: 5 });

    remoteConfig.mockReturnValue({
      environment: "ppr",
      maxDcRoamRetries: 2,
      chains: { ethereum: { enabled: true, environment: "stg" } },
    });

    expect(options).toMatchObject({ baseUrl: getEnv("A4_URL_STG"), maxDcRoamRetries: 2 });
  });

  it.each([
    [
      "missing",
      () => {
        throw new Error("Config not set");
      },
    ],
    ["invalid", () => "not a config"],
  ])("is off on a %s config", async (_, read) => {
    remoteConfig.mockImplementation(read);
    expect(await modeOf(optionsOf("ethereum"))).toBe("off");
  });

  it("names the A4 network of xrp ripple", async () => {
    remoteConfig.mockReturnValue({ chains: { ripple: { enabled: true } } });
    const options = optionsOf("xrp");

    expect(options.profile?.("xrp")?.network).toBe("ripple");
    expect(await options.networks?.()).toContain("ripple");
    expect(await modeOf(options, "ripple")).toBe("enabled");
  });

  it("hashes without WebCrypto", async () => {
    const webCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });
    try {
      const digest = await optionsOf("ethereum").sha256?.(new TextEncoder().encode("abc"));
      expect(Buffer.from(digest ?? []).toString("hex")).toBe(
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
      );
    } finally {
      if (webCrypto) Object.defineProperty(globalThis, "crypto", webCrypto);
      else Reflect.deleteProperty(globalThis, "crypto");
    }
  });
});
