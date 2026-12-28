import React from "react";
import { AccountIdSchema } from "@domain/entity-account";
import { act, render } from "tests/testSetup";
import { BTC_ACCOUNT, ETH_ACCOUNT } from "LLD/features/__mocks__/accounts.mock";
import { removeAccount } from "~/renderer/actions/accounts";
import { ActivationAccount } from "../ActivationAccount";

it("opens activation on the requested account and closes if it is removed", () => {
  const close = jest.fn();
  const body = jest.fn(() => null);
  const { store } = render(
    <ActivationAccount accountId={AccountIdSchema.parse(ETH_ACCOUNT.id)} onClose={close}>
      {body}
    </ActivationAccount>,
    { initialState: { accounts: [BTC_ACCOUNT, ETH_ACCOUNT] } },
  );

  expect(body).toHaveBeenLastCalledWith(ETH_ACCOUNT);
  expect(close).not.toHaveBeenCalled();

  act(() => {
    store.dispatch(removeAccount(ETH_ACCOUNT));
  });

  expect(close).toHaveBeenCalledTimes(1);
  expect(body).not.toHaveBeenCalledWith(BTC_ACCOUNT);
});
