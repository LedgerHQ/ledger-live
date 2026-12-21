import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, AccountRaw } from "@ledgerhq/types-live";
import { loadAccountRawAssignForFamily } from "../../coin-modules/registry";
import { getAccountRawAssignHooks } from "./accountRawAssign";

jest.mock("../../coin-modules/registry", () => ({
  loadAccountRawAssignForFamily: jest.fn(),
}));

const record = {
  state: { version: 3, data: { syncedHeight: 42 } },
  reservations: [{ id: "reserved:aa-0@0123456789abcdef", hash: "" }],
};

describe("getAccountRawAssignHooks", () => {
  it("keeps the account module record across a raw round trip", async () => {
    jest.mocked(loadAccountRawAssignForFamily).mockResolvedValue({});
    const hooks = await getAccountRawAssignHooks("stellar");

    const raw = {} as AccountRaw;
    hooks.assignToAccountRaw?.({ accountModule: record } as unknown as Account, raw);
    const revived = { currency: getCryptoCurrencyById("stellar") } as Account;
    await hooks.assignFromAccountRaw?.(JSON.parse(JSON.stringify(raw)), revived);

    expect(revived.accountModule).toEqual(record);
  });

  it("still runs the family hooks", async () => {
    const familyToRaw = jest.fn();
    const familyFromRaw = jest.fn();
    jest.mocked(loadAccountRawAssignForFamily).mockResolvedValue({
      assignToAccountRaw: familyToRaw,
      assignFromAccountRaw: familyFromRaw,
    });
    const hooks = await getAccountRawAssignHooks("tezos");

    hooks.assignToAccountRaw?.({} as Account, {} as AccountRaw);
    await hooks.assignFromAccountRaw?.({} as AccountRaw, {} as Account);

    expect(familyToRaw).toHaveBeenCalledTimes(1);
    expect(familyFromRaw).toHaveBeenCalledTimes(1);
  });

  it("writes no record for an account outside the account module", async () => {
    jest.mocked(loadAccountRawAssignForFamily).mockResolvedValue({});
    const hooks = await getAccountRawAssignHooks("stellar");

    const raw = {} as AccountRaw;
    hooks.assignToAccountRaw?.({} as Account, raw);

    expect(raw).not.toHaveProperty("accountModule");
  });
});
