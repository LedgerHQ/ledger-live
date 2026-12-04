import React from "react";
import { genAccount, genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { ArrowEvolutionUpMedium } from "@ledgerhq/native-ui/assets/icons";
import type { ValueChange } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import { useBalanceHistoryWithCountervalue } from "~/hooks/portfolio";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import {
  XRP_ACCOUNT,
  XRP_IOU_TOKEN_ACCOUNT,
  makeFrozenTokenAccount,
} from "~/families/xrp/__mocks__/account.mock";
import SubAccountRow from "../SubAccountRow";

jest.mock("~/hooks/portfolio", () => ({
  useBalanceHistoryWithCountervalue: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/families/xrp/config", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
  getXrpEnabledTokenStandards: jest.fn(),
}));

const mockUseBalanceHistoryWithCountervalue = jest.mocked(useBalanceHistoryWithCountervalue);

const ethereum = getCryptoCurrencyById("ethereum");
const usdt = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usd_tether__erc20_",
  parentCurrencyId: ethereum.id,
  tokenType: "erc20",
  contractAddress: "0xdac17f958d2ee523a2206206994597c13d831ec7",
  ticker: "USDT",
  name: "Tether USD",
  units: [{ name: "Tether USD", code: "USDT", magnitude: 6 }],
} as unknown as TokenCurrency;

const parentAccount = genAccount("sub-account-row-parent", { currency: ethereum });
const tokenAccount = genTokenAccount(0, parentAccount, usdt);

const mockChanges = (countervalueChange: ValueChange, cryptoChange: ValueChange) =>
  mockUseBalanceHistoryWithCountervalue.mockReturnValue({
    history: [],
    countervalueAvailable: true,
    countervalueReceiveSum: 0,
    countervalueSendSum: 0,
    countervalueChange,
    cryptoChange,
  });

const renderRow = (useCounterValue: boolean) =>
  render(
    <SubAccountRow
      account={tokenAccount}
      parentAccount={parentAccount}
      onSubAccountPress={jest.fn()}
      onSubAccountLongPress={jest.fn()}
      useCounterValue={useCounterValue}
      testID="sub-account-row"
    />,
  );

describe("SubAccountRow", () => {
  it("shows the variation with its arrow when the percentage is known", () => {
    mockChanges({ value: 12, percentage: 0.0123 }, { value: 12, percentage: null });

    renderRow(true);

    expect(screen.getByText("1.23%")).toBeVisible();
    expect(screen.UNSAFE_queryByType(ArrowEvolutionUpMedium)).not.toBeNull();
  });

  it("hides the arrow when the countervalue change has no percentage", () => {
    mockChanges({ value: 12, percentage: undefined }, { value: 12, percentage: null });

    renderRow(true);

    expect(screen.UNSAFE_queryByType(ArrowEvolutionUpMedium)).toBeNull();
    expect(screen.queryByText(/%$/)).toBeNull();
  });

  it("shows the Frozen tag next to a frozen XRPL token", () => {
    mockChanges({ value: 0, percentage: null }, { value: 0, percentage: null });
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);

    render(
      <SubAccountRow
        account={makeFrozenTokenAccount(XRP_IOU_TOKEN_ACCOUNT)}
        parentAccount={XRP_ACCOUNT}
        onSubAccountPress={jest.fn()}
        onSubAccountLongPress={jest.fn()}
        testID="sub-account-row"
      />,
    );

    expect(screen.getByTestId("sub-account-row-tag")).toHaveTextContent("Frozen");
  });

  it("shows no tag for a token its family does not tag", () => {
    mockChanges({ value: 12, percentage: 0.0123 }, { value: 12, percentage: null });

    renderRow(true);

    expect(screen.queryByTestId("sub-account-row-tag")).toBeNull();
  });

  it("hides the arrow for the crypto change, which never has a percentage", () => {
    mockChanges({ value: 12, percentage: 0.0123 }, { value: 12, percentage: null });

    renderRow(false);

    expect(screen.UNSAFE_queryByType(ArrowEvolutionUpMedium)).toBeNull();
  });
});
