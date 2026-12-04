import React from "react";
import { screen, within } from "@testing-library/react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  makeTronTestStore,
  renderSettled,
  testAccountUUID,
  tronTestWrapper,
} from "../__tests__/tronTestStore";
import { createAccountDetailBalanceSummary } from "./createAccountDetailBalanceSummary";

const TRX = (value: number) => String(value * 1e6);

const card = (id: string) =>
  within(screen.getByTestId(`account-detail-tron-balance-summary-${id}`));

const AccountDetailBalanceSummary = createAccountDetailBalanceSummary();

describe("Tron AccountDetailBalanceSummary", () => {
  it("shows the four cards of the account", async () => {
    await renderSettled(
      <AccountDetailBalanceSummary accountUUID={testAccountUUID} discreetMode={false} />,
      {
        wrapper: tronTestWrapper(
          makeTronTestStore({
            balance: { balance: TRX(132), spendableBalance: TRX(5) },
            resources: { energy: "42", bandwidth: "500" },
          }),
        ),
      },
    );

    expect(await card("available").findByText("5 TRX")).toBeInTheDocument();
    expect(card("available").getByText("Available balance")).toBeInTheDocument();
    expect(card("frozen").getByText("127 TRX")).toBeInTheDocument();
    expect(card("bandwidth").getByText("500")).toBeInTheDocument();
    expect(card("energy").getByText("42")).toBeInTheDocument();
  });

  it("shows dashes everywhere while the account data is not read yet", async () => {
    await renderSettled(
      <AccountDetailBalanceSummary accountUUID={testAccountUUID} discreetMode={false} />,
      {
        wrapper: tronTestWrapper(),
      },
    );

    for (const id of ["available", "frozen", "bandwidth", "energy"]) {
      expect(card(id).getByText("–")).toBeInTheDocument();
    }
  });

  it("renders nothing on a token", async () => {
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
      "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    );

    const { container } = await renderSettled(
      <AccountDetailBalanceSummary
        accountUUID={testAccountUUID}
        tokenId={tokenId}
        discreetMode={false}
      />,
      { wrapper: tronTestWrapper() },
    );

    expect(container).toBeEmptyDOMElement();
  });
});
