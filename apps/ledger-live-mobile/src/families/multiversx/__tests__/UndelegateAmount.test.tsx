import React from "react";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import BigNumber from "bignumber.js";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import PickAmount from "../components/Flows/Undelegate/components/PickAmount";
import { makeMultiversXAccount, ONE_EGLD } from "../__mocks__/account.mock";
import { DELEGATION_CONTRACT, PROVIDERS } from "../__mocks__/providers.mock";

describe("MultiversX undelegate PickAmount", () => {
  beforeAll(async () => {
    await getAccountBridge(makeMultiversXAccount());
  });

  it("should send a prepared undelegate transaction to the delegation contract", async () => {
    const account = makeMultiversXAccount();
    const navigation = { navigate: jest.fn() };

    render(
      <PickAmount
        navigation={navigation as never}
        route={
          {
            params: {
              account,
              validator: PROVIDERS[0],
              amount: new BigNumber(ONE_EGLD),
            },
          } as never
        }
      />,
    );

    await act(() => jest.runOnlyPendingTimersAsync());

    fireEvent.press(screen.getByText("Continue"));

    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith(
      ScreenName.MultiversXUndelegationSelectDevice,
      {
        accountId: account.id,
        transaction: expect.objectContaining({
          mode: "undelegate",
          recipient: DELEGATION_CONTRACT,
        }),
      },
    );
  });
});
