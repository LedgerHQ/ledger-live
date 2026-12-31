import React from "react";
import { render, screen } from "@tests/test-renderer";
import ValidationSuccess from "../components/Flows/Claim/components/ValidationSuccess";
import { makeMultiversXAccount } from "../__mocks__/account.mock";

const renderScreen = (mode: string) => {
  const account = makeMultiversXAccount();

  render(
    <ValidationSuccess
      navigation={{ navigate: jest.fn(), getParent: jest.fn() } as never}
      route={
        {
          params: {
            accountId: account.id,
            transaction: { mode },
            result: account.operations[0],
          },
        } as never
      }
    />,
  );
};

describe("MultiversX claim ValidationSuccess", () => {
  it("should show the claim title for a claimReward transaction", () => {
    renderScreen("claimReward");

    expect(
      screen.getByText(
        "You have successfully claimed your rewards. They were added to your available balance.",
      ),
    ).toBeVisible();
  });

  it("should show the stake title for a compoundReward transaction", () => {
    renderScreen("compoundReward");

    expect(
      screen.getByText("Your rewards were staked to the same Staking Provider."),
    ).toBeVisible();
  });
});
