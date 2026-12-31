import React from "react";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { Transaction } from "@ledgerhq/live-common/families/multiversx/types";
import { HttpResponse, http, server } from "@tests/server";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import PickValidator from "../components/Flows/Delegate/components/PickValidator";
import { makeMultiversXAccount } from "../__mocks__/account.mock";
import {
  DELEGATION_CONTRACT,
  PROVIDER_NAME,
  PROVIDERS,
  PROVIDERS_URL,
} from "../__mocks__/providers.mock";

describe("MultiversX delegate PickValidator", () => {
  beforeAll(async () => {
    await getAccountBridge(makeMultiversXAccount());
  });

  beforeEach(() => {
    server.use(http.get(PROVIDERS_URL, () => HttpResponse.json(PROVIDERS)));
  });

  it("should list the providers from the delegation API", async () => {
    const account = makeMultiversXAccount();
    const bridge = await getAccountBridge(account);
    const navigation = { navigate: jest.fn() };

    const transaction: Transaction = bridge.updateTransaction(bridge.createTransaction(account), {
      mode: "delegate",
    });

    render(
      <PickValidator
        navigation={navigation as never}
        route={{ params: { account, transaction } } as never}
      />,
    );

    const providerLabel = await screen.findByText(PROVIDER_NAME);
    fireEvent.press(providerLabel);

    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith(ScreenName.MultiversXDelegationValidator, {
      account,
      transaction: expect.objectContaining({ recipient: DELEGATION_CONTRACT }),
    });
  });
});
