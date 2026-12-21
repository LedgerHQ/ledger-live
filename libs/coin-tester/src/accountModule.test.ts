import { accountModuleConfig } from "./accountModule";

describe("accountModuleConfig", () => {
  const previous = process.env.COIN_TESTER_ACCOUNT_MODULE;
  afterEach(() => {
    if (previous === undefined) delete process.env.COIN_TESTER_ACCOUNT_MODULE;
    else process.env.COIN_TESTER_ACCOUNT_MODULE = previous;
  });

  it("lists nothing by default", () => {
    delete process.env.COIN_TESTER_ACCOUNT_MODULE;
    expect(accountModuleConfig("tezos")).toEqual({});
  });

  it("lists the currency when the variable is set", () => {
    process.env.COIN_TESTER_ACCOUNT_MODULE = "1";
    expect(accountModuleConfig("tezos")).toEqual({
      config_generic_account_module: { type: "object", default: { currencies: ["tezos"] } },
    });
  });
});
