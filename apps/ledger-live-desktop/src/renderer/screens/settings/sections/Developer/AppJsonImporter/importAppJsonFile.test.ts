import type { TFunction } from "i18next";
import { importAppJsonFile, InvalidAppJsonError } from "./importAppJsonFile";

const mockDecode = jest.fn();
jest.mock("~/helpers/accountModel", () => ({
  __esModule: true,
  default: { decode: (raw: unknown) => mockDecode(raw) },
}));
jest.mock("~/renderer/actions/accounts", () => ({
  initAccounts: (decoded: unknown) => ({ type: "INIT_ACCOUNTS", decoded }),
}));
jest.mock("~/renderer/actions/settings", () => ({
  fetchSettings: (settings: unknown) => ({ type: "FETCH_SETTINGS", settings }),
}));

const t = ((key: string) => key) as unknown as TFunction;
const fileOf = (content: unknown) => JSON.stringify(content);
const dispatch = jest.fn();

describe("importAppJsonFile", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects a file without a data field", async () => {
    await expect(importAppJsonFile(fileOf({}), dispatch, t)).rejects.toBeInstanceOf(
      InvalidAppJsonError,
    );
  });

  it("rejects encrypted accounts", async () => {
    await expect(
      importAppJsonFile(fileOf({ data: { accounts: "encrypted" } }), dispatch, t),
    ).rejects.toBeInstanceOf(InvalidAppJsonError);
  });

  it("stores decoded accounts and settings, and reports failed accounts", async () => {
    mockDecode
      .mockResolvedValueOnce(["account", "userData"])
      .mockRejectedValueOnce(new Error("bad"));
    const accounts = [{ data: { currencyId: "bitcoin" } }, { data: { currencyId: "ethereum" } }];

    const result = await importAppJsonFile(
      fileOf({ data: { accounts, settings: { developerMode: true, theme: "light" } } }),
      dispatch,
      t,
    );

    expect(result).toEqual({
      importedCount: 1,
      failedCount: 1,
      failedEntries: [{ currencyId: "ethereum", accountName: undefined, reason: "bad" }],
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "INIT_ACCOUNTS",
      decoded: [["account", "userData"]],
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "FETCH_SETTINGS",
      settings: { developerMode: true },
    });
    expect(dispatch).toHaveBeenCalledWith({
      type: "settingsTheme/restoreSettingsTheme",
      payload: { theme: "light" },
    });
  });
});
