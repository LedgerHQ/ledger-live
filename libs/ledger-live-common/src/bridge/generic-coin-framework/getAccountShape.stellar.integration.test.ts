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

  it("resumes from the stored account after a restart, the history kept in its rows only", async () => {
    const first = await genericGetAccountShape("stellar", "local")(info, syncConfig);
    const restarted = JSON.parse(JSON.stringify(first));

    const second = await genericGetAccountShape("stellar", "local")(
      {
        ...info,
        initialAccount: {
          pendingOperations: [],
          ...first,
          operations: first.operations,
          accountModule: restarted.accountModule,
        },
      },
      syncConfig,
    );

    expect(Object.keys(restarted.accountModule)).toEqual(["state"]);
    expect(restarted.accountModule.state.data.syncedHeight).toBeGreaterThan(0);
    expect(
      first.operations?.every(
        op => (op.extra as { accountModule?: unknown }).accountModule !== undefined,
      ),
    ).toBe(true);
    expect(second.operations?.map(op => op.id)).toEqual(first.operations?.map(op => op.id));
  });
});
