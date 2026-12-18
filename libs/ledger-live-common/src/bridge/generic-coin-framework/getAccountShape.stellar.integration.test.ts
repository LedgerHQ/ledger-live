import "../../__tests__/test-helpers/setup.integration";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { stellarConfig } from "../../families/stellar/config";
import { genericGetAccountShape } from "./getAccountShape";

// A listed currency: every step goes through the account module.
jest.mock("./account-module/config", () => ({
  ...jest.requireActual("./account-module/config"),
  isListedAccountModuleCurrency: () => true,
}));

const ADDRESS = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const syncConfig = { paginationConfig: {}, blacklistedTokenIds: [] };

describe("genericGetAccountShape on Stellar", () => {
  const info = {
    address: ADDRESS,
    currency: getCryptoCurrencyById("stellar"),
    derivationMode: "",
    derivationPath: "44'/148'/0'",
    index: 0,
  } as any;

  beforeAll(() => {
    LiveConfig.setConfig(stellarConfig);
  });

  it("charges no fee on a transaction another account paid", async () => {
    const paidBySender = "1abd0a07b5eff5230cf0c13d0d192a732f0a43b6e207a273a2e35754c6cd46de";
    const shape = await genericGetAccountShape("stellar", "local")(info, syncConfig);
    const operation = shape.operations?.find(op => op.hash === paidBySender);
    expect(operation?.fee.toString()).toBe("0");
  });

  it("serves the second sync from the stored history", async () => {
    const first = await genericGetAccountShape("stellar", "local")(info, syncConfig);
    const second = await genericGetAccountShape("stellar", "local")(
      { ...info, initialAccount: { pendingOperations: [], ...first } },
      syncConfig,
    );
    expect(second.operations?.map(op => op.id)).toEqual(first.operations?.map(op => op.id));
  });

  it("resumes from the account module record after a restart", async () => {
    const first = await genericGetAccountShape("stellar", "local")(info, syncConfig);
    const persisted = JSON.parse(JSON.stringify(first.accountModule));

    const second = await genericGetAccountShape("stellar", "local")(
      { ...info, initialAccount: { pendingOperations: [], ...first, accountModule: persisted } },
      syncConfig,
    );

    expect(persisted.state.data.syncedHeight).toBeGreaterThan(0);
    expect(persisted.history).toHaveLength(first.accountModule?.history.length ?? -1);
    expect(second.operations?.map(op => op.id)).toEqual(first.operations?.map(op => op.id));
  });
});
