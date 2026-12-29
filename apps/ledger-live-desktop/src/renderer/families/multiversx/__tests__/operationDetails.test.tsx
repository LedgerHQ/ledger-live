import React from "react";
import BigNumber from "bignumber.js";
import type { MultiversXOperation } from "@ledgerhq/live-common/families/multiversx/types";
import type { Account, OperationType, TokenAccount } from "@ledgerhq/types-live";
import { CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { mockTokenCurrency } from "@domain/entity-currency-token/schema.mock";
import { HttpResponse, http, server } from "tests/server";
import { render, screen } from "tests/testSetup";
import { makeMultiversXAccount } from "../__mocks__/account.mock";
import {
  DELEGATION_CONTRACT,
  PROVIDER_NAME,
  PROVIDERS,
  PROVIDERS_URL,
} from "../__mocks__/providers.mock";
import operationDetails, { OperationDetailsDelegation } from "../operationDetails";

const { OperationDetailsExtra } = operationDetails;

const AMOUNT = new BigNumber("1000000000000000000");

const account = makeMultiversXAccount();

const MEX = mockTokenCurrency({
  id: TokenCurrencyIdSchema.parse("elrond/esdt/4d45582d343535633537"),
  parentCurrencyId: CryptoCurrencyIdSchema.parse("elrond"),
  contractAddress: "4d45582d343535633537",
  tokenType: "esdt",
  name: "MEX",
  ticker: "MEX",
  units: [{ name: "MEX", code: "MEX", magnitude: 18 }],
});

const makeGenericOperation = (type: OperationType): MultiversXOperation => {
  return {
    ...account.operations[0],
    type,
    contract: undefined,
    extra: { amount: AMOUNT, contract: DELEGATION_CONTRACT },
  };
};

const makeLegacyOperation = (type: OperationType): MultiversXOperation => {
  return {
    ...account.operations[0],
    type,
    contract: DELEGATION_CONTRACT,
    extra: { amount: AMOUNT },
  };
};

describe("MultiversX operation details", () => {
  beforeEach(() => {
    server.use(
      http.get(PROVIDERS_URL, () => {
        return HttpResponse.json(PROVIDERS);
      }),
    );
  });

  describe.each([
    ["generic bridge (extra.contract)", makeGenericOperation],
    ["legacy bridge (contract)", makeLegacyOperation],
  ])("on the %s", (_, makeOperation) => {
    it.each<OperationType>(["UNDELEGATE", "WITHDRAW_UNBONDED", "REWARD"])(
      "shows the provider of a %s operation",
      async type => {
        render(
          <OperationDetailsExtra account={account} operation={makeOperation(type)} type={type} />,
        );

        expect(await screen.findByText(PROVIDER_NAME)).toBeVisible();
      },
    );

    it("shows the provider and the amount of a DELEGATE operation", async () => {
      render(
        <OperationDetailsDelegation account={account} operation={makeOperation("DELEGATE")} />,
      );

      expect(await screen.findByText(PROVIDER_NAME)).toBeVisible();
      expect(screen.getByText(DELEGATION_CONTRACT)).toBeVisible();
      expect(screen.getByText(/^1 EGLD$/)).toBeVisible();
    });
  });

  it("renders an ESDT operation of a token account", () => {
    const tokenOperation: MultiversXOperation = {
      ...account.operations[0],
      type: "OUT",
      extra: {},
    };
    const tokenAccount = {
      type: "TokenAccount",
      id: `${account.id}+mex`,
      parentId: account.id,
      token: MEX,
      balance: AMOUNT,
      spendableBalance: AMOUNT,
      creationDate: new Date(),
      operationsCount: 1,
      operations: [tokenOperation],
      pendingOperations: [],
      swapHistory: [],
    } as unknown as TokenAccount;

    const { container } = render(
      <OperationDetailsExtra
        account={tokenAccount as unknown as Account}
        operation={tokenOperation}
        type="OUT"
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
