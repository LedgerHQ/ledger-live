import React from "react";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import PickMethod from "../components/Flows/Claim/components/PickMethod";
import { makeDelegation, makeMultiversXAccount, ONE_EGLD } from "../__mocks__/account.mock";
import { DELEGATION_CONTRACT, PROVIDER_NAME } from "../__mocks__/providers.mock";

const navigation = { navigate: jest.fn() };

const renderScreen = (account = makeMultiversXAccount([makeDelegation()])) => {
  render(
    <PickMethod
      navigation={navigation as never}
      route={
        {
          params: {
            account,
            recipient: DELEGATION_CONTRACT,
            value: ONE_EGLD,
            name: PROVIDER_NAME,
          },
        } as never
      }
    />,
  );

  return act(() => jest.runOnlyPendingTimersAsync());
};

const continueWithTransaction = () => {
  fireEvent.press(screen.getByText("Continue"));
  return navigation.navigate.mock.calls[0][1].transaction;
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("MultiversX claim PickMethod", () => {
  beforeAll(async () => {
    await getAccountBridge(makeMultiversXAccount());
  });

  it("should offer both the claim and the stake methods", async () => {
    await renderScreen();

    expect(screen.getByText("Claim Rewards")).toBeVisible();
    expect(screen.getByText("Stake Rewards")).toBeVisible();
    expect(
      screen.getByText("They will be claimed now and added to your available balance."),
    ).toBeVisible();
  });

  it("should send a prepared claimReward transaction by default", async () => {
    await renderScreen();

    expect(continueWithTransaction()).toMatchObject({
      mode: "claimReward",
      recipient: DELEGATION_CONTRACT,
    });
    expect(navigation.navigate).toHaveBeenCalledWith(
      ScreenName.MultiversXClaimRewardsSelectDevice,
      expect.anything(),
    );
  });

  it("should send a compoundReward transaction when staking the rewards", async () => {
    await renderScreen();

    fireEvent.press(screen.getByText("Stake Rewards"));

    const stakeInfo = await screen.findByText(
      "They will be claimed now and automatically staked to the same Staking Provider.",
    );

    expect(stakeInfo).toBeVisible();
    expect(continueWithTransaction().mode).toBe("compoundReward");
  });
});
