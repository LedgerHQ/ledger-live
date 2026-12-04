import React from "react";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import {
  LegacyAccountEntrySchema,
  accountsSlice,
  legacyAccountsSynced,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CoinUI, CoinUIAccountProps } from "@features/platform-coin-ui";
import { fireEvent, render, renderHook, screen } from "tests/testSetup";
import { toLegacyFamily } from "./toLegacyFamily";

const entry = LegacyAccountEntrySchema.parse(mockAccountEntry());
const account = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: entry.legacyId,
};
const initialState = {
  accountEntries: accountsSlice.reducer(undefined, legacyAccountsSynced([entry])),
};

const labelled =
  (label: string) =>
  ({ accountUUID }: CoinUIAccountProps) => <span>{`${label} ${accountUUID}`}</span>;
const onPress = jest.fn();
const Icon = ({ size }: { size?: number }) => <i data-testid="action-icon">{size}</i>;
const addressConfig = jest.fn(() => ({ isSupported: true, notices: [] }));

const fakeFamily: CoinUI = {
  accountDetail: {
    BalanceSummary: ({ accountUUID, discreetMode }) => (
      <span>{`balance ${accountUUID} ${discreetMode}`}</span>
    ),
    BalanceHeader: labelled("balanceHeader"),
    SubHeader: labelled("subHeader"),
    EarnBanner: labelled("earnBanner"),
    Delegations: labelled("delegations"),
    PendingTransferProposals: labelled("proposals"),
    tokenList: {
      hasSpecificTokenWording: true,
      AddTokenButton: ({ accountUUID, onPress: addToken }) => (
        <button onClick={addToken}>{`addToken ${accountUUID}`}</button>
      ),
    },
  },
  accountActions: {
    useAccountActions: props =>
      props
        ? [
            {
              id: `stake-${props.accountUUID}`,
              label: "Stake",
              icon: Icon,
              disabled: true,
              disabledReason: "Not now",
              testID: "stake-button",
              tracking: { event: "button_clicked2", properties: { button: "stake" } },
              onPress,
            },
          ]
        : [],
  },
  receive: { addressConfig },
};

describe("toLegacyFamily", () => {
  const legacy = toLegacyFamily(fakeFamily);

  it.each([
    ["AccountDetailDelegations", `delegations ${entry.accountUUID}`],
    ["AccountSubHeader", `subHeader ${entry.accountUUID}`],
    ["StakeBanner", `earnBanner ${entry.accountUUID}`],
    ["PendingTransferProposals", `proposals ${entry.accountUUID}`],
  ] as const)("plugs %s into the legacy slot with the coin UI props", (slot, text) => {
    const Slot = legacy[slot];
    if (!Slot) throw new Error(`${slot} is missing`);

    render(<Slot account={account} parentAccount={account} />, { initialState });

    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("plugs the balance summary with the discreet mode", () => {
    const Slot = legacy.AccountDetailBalanceSummary;
    if (!Slot) throw new Error("AccountDetailBalanceSummary is missing");

    render(<Slot account={account} discreetMode counterValue={account.currency} />, {
      initialState,
    });

    expect(screen.getByText(`balance ${entry.accountUUID} true`)).toBeInTheDocument();
  });

  it("maps the token list, the add token button becoming the receive button", () => {
    const ReceiveButton = legacy.tokenList?.ReceiveButton;
    if (!ReceiveButton) throw new Error("ReceiveButton is missing");

    const onClick = jest.fn();
    render(<ReceiveButton account={account} onClick={onClick} />, { initialState });

    expect(legacy.tokenList?.hasSpecificTokenWording).toBe(true);
    fireEvent.click(screen.getByText(`addToken ${entry.accountUUID}`));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("maps account actions to manage actions", () => {
    const { result } = renderHook(
      () => legacy.accountHeaderManageActions?.({ account, parentAccount: undefined }),
      { initialState },
    );

    const [action] = result.current ?? [];
    expect(result.current).toHaveLength(1);
    expect(action).toMatchObject({
      key: `stake-${entry.accountUUID}`,
      event: "button_clicked2",
      eventProperties: { button: "stake" },
      label: "Stake",
      disabled: true,
      tooltip: "Not now",
      accountActionsTestId: "stake-button",
    });
    action.onClick();
    expect(onPress).toHaveBeenCalledTimes(1);
    const ManageIcon = action.icon;
    render(<ManageIcon size={16} overrideColor="red" currency={account.currency} />);
    expect(screen.getByTestId("action-icon")).toHaveTextContent("16");
  });

  it("sends no event for an action without tracking", () => {
    const withoutTracking = toLegacyFamily({
      accountActions: { useAccountActions: () => [{ id: "Plain", label: "Plain", onPress }] },
    });
    const { result } = renderHook(
      () => withoutTracking.accountHeaderManageActions?.({ account, parentAccount: undefined }),
      { initialState },
    );

    expect(result.current?.[0]).not.toHaveProperty("event");
    expect(result.current?.[0]).not.toHaveProperty("eventProperties");
  });

  it("gives no manage action until the account is known", () => {
    const { result } = renderHook(() =>
      legacy.accountHeaderManageActions?.({ account, parentAccount: undefined }),
    );

    expect(result.current).toEqual([]);
  });

  it("passes the receive address config through", () => {
    expect(legacy.receiveAddressConfig).toBe(addressConfig);
  });

  it("leaves every legacy slot undefined for an empty coin UI", () => {
    expect(Object.values(toLegacyFamily({})).filter(Boolean)).toEqual([]);
  });
});
