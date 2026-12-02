import { accountEntriesState, accountTarget } from "tests/accountModelState";
import { act, renderHook } from "tests/testSetup";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { saveSettings } from "~/renderer/actions/settings";
import { useAccountDetailSettingsAdapter } from "./useAccountDetailSettingsAdapter";

const account = genAccount("account-detail-removal-adapter", {
  currency: getCryptoCurrencyById("ethereum"),
  subAccountsCount: 0,
});
const { accountUUID } = accountTarget(account);

describe("useAccountDetailSettingsAdapter", () => {
  it("keeps the account until unmount when the settings adapter is recreated", () => {
    const { result, store, unmount } = renderHook(
      () => useAccountDetailSettingsAdapter(accountUUID),
      { initialState: { accounts: [account] } },
    );

    act(() => {
      result.current.removeAccount(account);
    });
    act(() => {
      store.dispatch(saveSettings({ locale: "fr" }));
    });

    expect(store.getState().accounts.map(item => item.id)).toContain(account.id);

    unmount();

    expect(store.getState().accounts.map(item => item.id)).not.toContain(account.id);
  });

  it("gives the descriptor of the account as its advanced logs, from the model alone", () => {
    const { result } = renderHook(() => useAccountDetailSettingsAdapter(accountUUID), {
      initialState: accountEntriesState([account]),
    });

    expect(result.current.getAdvancedLogs(account)).toMatchObject({
      purpose: "account",
      version: "2",
      type: "address",
      network: "ethereum",
    });
  });

  it("gives no logs for an account the model does not hold", () => {
    const { result } = renderHook(() => useAccountDetailSettingsAdapter(accountUUID), {
      initialState: { accounts: [account] },
    });

    expect(result.current.getAdvancedLogs(account)).toEqual({});
  });
});
