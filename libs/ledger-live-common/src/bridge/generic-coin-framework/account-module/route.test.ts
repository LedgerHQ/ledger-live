import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { accountModuleConfig } from "./config";
import { accountModuleOf } from "./route";

jest.mock("./host", () => ({
  ...jest.requireActual("./host"),
  bindAccountModule: jest.fn(async () => "module"),
}));

const KEY = "config_generic_account_module";
const stellar = getCryptoCurrencyById("stellar");
const account = { type: "Account", currency: stellar } as never;

describe("the generic bridge's account module gate", () => {
  beforeAll(() => {
    LiveConfig.setConfig(accountModuleConfig);
  });

  afterEach(() => {
    LiveConfig.setOverride(KEY, undefined);
  });

  it("keeps an account on the coin module when no currency is listed", async () => {
    expect(await accountModuleOf(account, "local", {})).toBeUndefined();
  });

  it("binds the account module for a listed currency", async () => {
    LiveConfig.setOverride(KEY, { currencies: ["stellar"] });

    expect(await accountModuleOf(account, "local", {})).toBe("module");
  });

  it("keeps another currency on the coin module when one is listed", async () => {
    LiveConfig.setOverride(KEY, { currencies: ["tezos"] });

    expect(await accountModuleOf(account, "local", {})).toBeUndefined();
  });
});
