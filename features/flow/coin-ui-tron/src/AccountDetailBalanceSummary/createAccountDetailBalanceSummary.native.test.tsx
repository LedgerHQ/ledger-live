import React from "react";
import { act, render, screen, within } from "@testing-library/react-native";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { nativeWording } from "../__tests__/nativeWording";
import {
  makeTronHost,
  makeTronTestStore,
  testAccountUUID,
  tronTestWrapper,
} from "../__tests__/tronTestStore";
import { createAccountDetailBalanceSummary } from "./createAccountDetailBalanceSummary";

const TRX = (value: number) => String(value * 1e6);

const AccountDetailBalanceSummary = createAccountDetailBalanceSummary();

const renderSummary = (reads: Parameters<typeof makeTronTestStore>[0], discreetMode = false) =>
  render(
    <AccountDetailBalanceSummary accountUUID={testAccountUUID} discreetMode={discreetMode} />,
    {
      wrapper: tronTestWrapper(makeTronTestStore(reads), makeTronHost().coinUIHost, nativeWording),
    },
  );

const card = async (id: string) =>
  within(await screen.findByTestId(`account-detail-tron-balance-summary-${id}`));

describe("Tron AccountDetailBalanceSummary on native", () => {
  it("shows the available balance", async () => {
    renderSummary({ balance: { balance: TRX(8), spendableBalance: TRX(5) }, resources: {} });

    expect((await card("available")).getByText("5 TRX")).toBeTruthy();
  });

  it("shows the tron power as the frozen amount", async () => {
    renderSummary({
      balance: { balance: TRX(8), spendableBalance: TRX(5) },
      resources: { tronPower: 7 },
    });

    expect((await card("frozen")).getByText("7")).toBeTruthy();
  });

  it("shows the bandwidth and the energy in the user's locale", async () => {
    renderSummary({
      balance: { balance: TRX(8), spendableBalance: TRX(5) },
      resources: { bandwidth: "1400", energy: "42" },
    });

    expect((await card("bandwidth")).getByText("1,400")).toBeTruthy();
    expect((await card("energy")).getByText("42")).toBeTruthy();
  });

  it("shows a dash for the bandwidth and the energy when there is none", async () => {
    renderSummary({
      balance: { balance: TRX(8), spendableBalance: TRX(5) },
      resources: { bandwidth: "0", energy: "0" },
    });

    expect((await card("bandwidth")).getByText("-")).toBeTruthy();
    expect((await card("energy")).getByText("-")).toBeTruthy();
  });

  it("renders nothing while the account has no Tron resources yet", async () => {
    renderSummary({ balance: { balance: TRX(8), spendableBalance: TRX(5) } });
    await act(async () => undefined);

    expect(screen.queryByTestId("account-detail-tron-balance-summary")).toBeNull();
  });

  it("renders nothing on a token", async () => {
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
      "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    );

    render(
      <AccountDetailBalanceSummary accountUUID={testAccountUUID} tokenId={tokenId} discreetMode />,
      {
        wrapper: tronTestWrapper(
          makeTronTestStore({ resources: {} }),
          makeTronHost().coinUIHost,
          nativeWording,
        ),
      },
    );
    await act(async () => undefined);

    expect(screen.queryByTestId("account-detail-tron-balance-summary")).toBeNull();
  });
});
