import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account } from "@ledgerhq/types-live";
import { accountEntriesState } from "tests/accountModelState";
import { renderHook } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useAccountSettingsAdapter } from "../useAccountSettingsAdapter";

const ethAccount: Account = {
  ...genAccount("settings-adapter-eth", { currency: getCryptoCurrencyById("ethereum") }),
  freshAddress: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
};

const getAdvancedLogs = (accounts: Account[], entriesOf: Account[]) =>
  renderHook(() => useAccountSettingsAdapter().getAdvancedLogs(ethAccount), {
    initialState: { accounts, ...accountEntriesState(entriesOf) },
  }).result.current;

describe("useAccountSettingsAdapter", () => {
  it("shows the descriptor of the account as its advanced logs, with the key masked", () => {
    const logs = getAdvancedLogs([ethAccount], [ethAccount]);

    expect(logs).toMatchObject({
      purpose: "account",
      version: "2",
      type: "address",
      network: "ethereum",
      key: "0x71C7…976F",
    });
    expect(JSON.stringify(logs)).not.toContain(ethAccount.freshAddress);
  });

  it("gives no logs for an account the model does not hold", () => {
    expect(getAdvancedLogs([ethAccount], [])).toEqual({});
  });
});
