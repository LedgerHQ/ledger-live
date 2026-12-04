import React from "react";
import { screen } from "@testing-library/react";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import {
  makeTronHost,
  makeTronTestStore,
  renderSettled,
  testAccountUUID,
  tronTestWrapper,
} from "../__tests__/tronTestStore";
import { createAccountDetailDelegations } from "./createAccountDetailDelegations";

const AccountDetailDelegations = createAccountDetailDelegations(makeTronHost().host);

describe("Tron AccountDetailDelegations", () => {
  it("renders the shared delegations of a Tron account", async () => {
    await renderSettled(<AccountDetailDelegations accountUUID={testAccountUUID} />, {
      wrapper: tronTestWrapper(makeTronTestStore({ resources: {} })),
    });

    expect(await screen.findByTestId("account-detail-tron-votes")).toBeInTheDocument();
  });

  it("renders nothing while the account has no Tron resources yet", async () => {
    const { container } = await renderSettled(
      <AccountDetailDelegations accountUUID={testAccountUUID} />,
      {
        wrapper: tronTestWrapper(),
      },
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing on a token", async () => {
    const tokenId = CryptoOrTokenCurrencyIdSchema.parse(
      "tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t",
    );

    const { container } = await renderSettled(
      <AccountDetailDelegations accountUUID={testAccountUUID} tokenId={tokenId} />,
      { wrapper: tronTestWrapper(makeTronTestStore({ resources: {} })) },
    );

    expect(container).toBeEmptyDOMElement();
  });
});
