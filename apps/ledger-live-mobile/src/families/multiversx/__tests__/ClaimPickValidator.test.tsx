import React from "react";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { HttpResponse, http, server } from "@tests/server";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import PickValidator from "../components/Flows/Claim/components/PickValidator";
import { makeDelegation, makeMultiversXAccount } from "../__mocks__/account.mock";
import {
  DELEGATION_CONTRACT,
  PROVIDER_NAME,
  PROVIDERS,
  PROVIDERS_URL,
} from "../__mocks__/providers.mock";

describe("MultiversX claim PickValidator", () => {
  beforeAll(async () => {
    await getAccountBridge(makeMultiversXAccount());
  });

  beforeEach(() => {
    server.use(http.get(PROVIDERS_URL, () => HttpResponse.json(PROVIDERS)));
  });

  it("should keep the provider of the delegation when the providers request fails", async () => {
    server.use(http.get(PROVIDERS_URL, () => HttpResponse.error()));

    const delegation = {
      ...makeDelegation(),
      validator: { ...PROVIDERS[0], identity: { name: "Saved provider" } } as never,
    };

    const navigation = { navigate: jest.fn() };

    render(
      <PickValidator
        navigation={navigation as never}
        route={
          {
            params: { account: makeMultiversXAccount([delegation]), delegations: [delegation] },
          } as never
        }
      />,
    );

    const providerLabel = await screen.findByText("Saved provider");
    fireEvent.press(providerLabel);

    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith(
      ScreenName.MultiversXClaimRewardsMethod,
      expect.objectContaining({
        transaction: expect.objectContaining({ recipient: DELEGATION_CONTRACT }),
      }),
    );
  });

  it("should start a claimReward transaction when the delegations came without providers", async () => {
    const delegation = makeDelegation();
    const navigation = { navigate: jest.fn() };

    render(
      <PickValidator
        navigation={navigation as never}
        route={
          {
            params: { account: makeMultiversXAccount([delegation]), delegations: [delegation] },
          } as never
        }
      />,
    );

    const providerLabel = await screen.findByText(PROVIDER_NAME);
    fireEvent.press(providerLabel);

    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith(
      ScreenName.MultiversXClaimRewardsMethod,
      expect.objectContaining({
        transaction: expect.objectContaining({
          mode: "claimReward",
          recipient: DELEGATION_CONTRACT,
        }),
      }),
    );
  });
});
