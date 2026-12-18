import { CRYPTO_CURRENCIES_REGISTRY } from "./registry";
import type { ExplorerView } from "./schema";
import {
  getAddressExplorer,
  getDefaultExplorerView,
  getStakePoolExplorer,
  getTokenExplorer,
  getTransactionExplorer,
  getValidatorExplorer,
} from "./explorer";

const view: ExplorerView = {
  tx: "https://explorer.test/tx/$hash",
  address: "https://explorer.test/address/$address",
  token: "https://explorer.test/token/$contractAddress?a=$address",
  stakePool: "https://explorer.test/pool/$poolId",
  validator: "https://explorer.test/validator/$address",
};

describe("getDefaultExplorerView", () => {
  it("returns the first explorer view of the currency", () => {
    const ethereum = CRYPTO_CURRENCIES_REGISTRY.ethereum;
    expect(getDefaultExplorerView(ethereum)).toBe(ethereum.explorerViews[0]);
  });

  it("returns undefined when the currency has no explorer view", () => {
    const currency = { ...CRYPTO_CURRENCIES_REGISTRY.ethereum, explorerViews: [] };
    expect(getDefaultExplorerView(currency)).toBeUndefined();
  });

  it("returns undefined when the currency carries no explorer views at all", () => {
    const { explorerViews: _ignored, ...currency } = CRYPTO_CURRENCIES_REGISTRY.ethereum;
    expect(
      getDefaultExplorerView(currency as typeof CRYPTO_CURRENCIES_REGISTRY.ethereum),
    ).toBeUndefined();
  });
});

describe.each([
  [
    "getTransactionExplorer",
    () => getTransactionExplorer(view, "0xhash"),
    "https://explorer.test/tx/0xhash",
  ],
  [
    "getAddressExplorer",
    () => getAddressExplorer(view, "0xabc"),
    "https://explorer.test/address/0xabc",
  ],
  [
    "getTokenExplorer",
    () => getTokenExplorer(view, "0xcontract", "0xowner"),
    "https://explorer.test/token/0xcontract?a=0xowner",
  ],
  [
    "getStakePoolExplorer",
    () => getStakePoolExplorer(view, "pool1"),
    "https://explorer.test/pool/pool1",
  ],
  [
    "getValidatorExplorer",
    () => getValidatorExplorer(view, "0xABC"),
    "https://explorer.test/validator/0xabc",
  ],
])("%s", (_name, build, expected) => {
  it("fills the template", () => {
    expect(build()).toBe(expected);
  });
});

describe("missing view or template", () => {
  it("returns undefined without an explorer view", () => {
    expect(getTransactionExplorer(undefined, "0xhash")).toBeUndefined();
    expect(getAddressExplorer(undefined, "0xabc")).toBeUndefined();
    expect(getTokenExplorer(undefined, "0xcontract", "0xowner")).toBeUndefined();
    expect(getStakePoolExplorer(undefined, "pool1")).toBeUndefined();
    expect(getValidatorExplorer(undefined, "0xabc")).toBeUndefined();
  });

  it("returns undefined when the view lacks the template", () => {
    expect(getTransactionExplorer({}, "0xhash")).toBeUndefined();
    expect(getAddressExplorer({}, "0xabc")).toBeUndefined();
    expect(getTokenExplorer({}, "0xcontract", "0xowner")).toBeUndefined();
    expect(getStakePoolExplorer({}, "pool1")).toBeUndefined();
    expect(getValidatorExplorer({}, "0xabc")).toBeUndefined();
  });
});

describe("EVM staking validator explorers", () => {
  it.each([
    ["sei_evm", "https://seistream.app/validators/0xabc"],
    ["monad", "https://monadvision.com/validator/0xabc"],
    ["zero_gravity", "https://explorer.0g.ai/mainnet/validators/0xabc/delegators"],
    ["somnia", "https://explorer.somnia.network/validators/0xabc"],
  ] as const)("%s", (id, expected) => {
    const currency = CRYPTO_CURRENCIES_REGISTRY[id];
    expect(getValidatorExplorer(getDefaultExplorerView(currency), "0xABC")).toBe(expected);
  });
});
