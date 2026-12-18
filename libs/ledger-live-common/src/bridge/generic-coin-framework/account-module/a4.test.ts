import type { A4ChainResolution } from "../a4/config";
import { a4OptionsOf } from "./a4";

const resolveA4ChainConfigMock = jest.fn<A4ChainResolution, [string]>();
jest.mock("../a4/config", () => ({
  ...jest.requireActual("../a4/config"),
  resolveA4ChainConfig: (network: string) => resolveA4ChainConfigMock(network),
}));
jest.mock("../a4/client/utils", () => ({
  ...jest.requireActual("../a4/client/utils"),
  resolveA4BaseUrl: (environment: string) => `https://a4.${environment}`,
}));

const chain = (overrides: Partial<A4ChainResolution>): A4ChainResolution => ({
  read: false,
  register: false,
  environment: "prd",
  maxDcRoamRetries: 5,
  ...overrides,
});

const context = {} as never;

describe("a4OptionsOf", () => {
  beforeEach(() => resolveA4ChainConfigMock.mockReset());

  it("gives no options for a currency A4 does not serve", () => {
    expect(a4OptionsOf("not-a-chain")).toBeUndefined();
  });

  it("reaches the chain's environment with its datacenter retries", () => {
    resolveA4ChainConfigMock.mockReturnValue(chain({ environment: "stg", maxDcRoamRetries: 2 }));

    expect(a4OptionsOf("ethereum")).toMatchObject({
      baseUrl: "https://a4.stg",
      maxDcRoamRetries: 2,
    });
  });

  it.each([
    [{ read: true, register: true }, "enabled"],
    [{ read: false, register: true }, "registerOnly"],
    [{ read: false, register: false }, "off"],
  ])("reads the mode from the chain's config on every call (%p)", async (entry, mode) => {
    resolveA4ChainConfigMock.mockReturnValue(chain({}));
    const options = a4OptionsOf("ethereum");
    resolveA4ChainConfigMock.mockReturnValue(chain(entry));

    const resolve = options?.mode as (context: never, network: string) => string;
    expect(await resolve(context, "ethereum")).toBe(mode);
  });

  it("names the A4 network of the currency, ripple for xrp", () => {
    resolveA4ChainConfigMock.mockReturnValue(chain({}));

    expect(a4OptionsOf("xrp")?.profile?.("xrp")?.network).toBe("ripple");
    expect(resolveA4ChainConfigMock).toHaveBeenCalledWith("ripple");
  });

  it("hashes without WebCrypto", async () => {
    resolveA4ChainConfigMock.mockReturnValue(chain({}));

    const digest = await a4OptionsOf("ethereum")?.sha256?.(new TextEncoder().encode("abc"));

    expect(Buffer.from(digest ?? []).toString("hex")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
