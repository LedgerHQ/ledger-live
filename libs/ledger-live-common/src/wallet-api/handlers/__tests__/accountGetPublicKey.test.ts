import { createAccountGetPublicKeyHandler } from "../accountGetPublicKey";
import * as accountGetPublicKey from "../../logic/accountGetPublicKey";
import * as converters from "../../converters";
import { AccountPublicKeyUnavailable } from "../../../errors";
import { createFixtureAccount } from "../../logic/__tests__/testHelpers";
import { getDepsFrom, makeHandlerDeps } from "./testHelpers";

jest.mock("../../logic/accountGetPublicKey");
jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
}));

const mockedAccountGetPublicKeyLogic = jest.mocked(accountGetPublicKey.accountGetPublicKeyLogic);
const mockedGetAccountIdFromWalletAccountId = jest.mocked(
  converters.getAccountIdFromWalletAccountId,
);

describe("createAccountGetPublicKeyHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fires the account.publicKeyUnavailable uiHook and still rejects when the key is unavailable", async () => {
    const account = createFixtureAccount("01");
    const uiAccountPublicKeyUnavailable = jest.fn();
    const handler = createAccountGetPublicKeyHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account], uiAccountPublicKeyUnavailable })),
    );
    mockedAccountGetPublicKeyLogic.mockRejectedValueOnce(new AccountPublicKeyUnavailable());
    mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(account.id);

    await expect(handler({ accountId: "wallet-account-id" })).rejects.toBeInstanceOf(
      AccountPublicKeyUnavailable,
    );
    expect(uiAccountPublicKeyUnavailable).toHaveBeenCalledTimes(1);
    expect(uiAccountPublicKeyUnavailable).toHaveBeenCalledWith({
      account,
      parentAccount: undefined,
    });
  });

  it("fires the uiHook when a serialized error carries the name but lost its prototype", async () => {
    const account = createFixtureAccount("01");
    const uiAccountPublicKeyUnavailable = jest.fn();
    const handler = createAccountGetPublicKeyHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account], uiAccountPublicKeyUnavailable })),
    );
    mockedAccountGetPublicKeyLogic.mockRejectedValueOnce({
      name: "AccountPublicKeyUnavailable",
    });
    mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(account.id);

    await expect(handler({ accountId: "wallet-account-id" })).rejects.toEqual({
      name: "AccountPublicKeyUnavailable",
    });
    expect(uiAccountPublicKeyUnavailable).toHaveBeenCalledTimes(1);
  });

  it("still rejects with the original error when the uiHook itself throws", async () => {
    const account = createFixtureAccount("01");
    const uiAccountPublicKeyUnavailable = jest.fn(() => {
      throw new Error("ui render failure");
    });
    const handler = createAccountGetPublicKeyHandler(
      getDepsFrom(makeHandlerDeps({ accounts: [account], uiAccountPublicKeyUnavailable })),
    );
    mockedAccountGetPublicKeyLogic.mockRejectedValueOnce(new AccountPublicKeyUnavailable());
    mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(account.id);

    await expect(handler({ accountId: "wallet-account-id" })).rejects.toBeInstanceOf(
      AccountPublicKeyUnavailable,
    );
    expect(uiAccountPublicKeyUnavailable).toHaveBeenCalledTimes(1);
  });

  it("does not fire the uiHook for unrelated errors but still rejects", async () => {
    const uiAccountPublicKeyUnavailable = jest.fn();
    const handler = createAccountGetPublicKeyHandler(
      getDepsFrom(makeHandlerDeps({ uiAccountPublicKeyUnavailable })),
    );
    mockedAccountGetPublicKeyLogic.mockRejectedValueOnce(new Error("account not found"));

    await expect(handler({ accountId: "x" })).rejects.toThrow("account not found");
    expect(uiAccountPublicKeyUnavailable).not.toHaveBeenCalled();
  });

  it("resolves with the public key on success", async () => {
    const handler = createAccountGetPublicKeyHandler(getDepsFrom(makeHandlerDeps()));
    mockedAccountGetPublicKeyLogic.mockResolvedValueOnce("edpkTestKey");

    await expect(handler({ accountId: "x" })).resolves.toBe("edpkTestKey");
  });
});
