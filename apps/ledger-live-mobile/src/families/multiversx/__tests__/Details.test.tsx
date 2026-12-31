import React from "react";
import BigNumber from "bignumber.js";
import type { MultiversXOperation } from "@ledgerhq/live-common/families/multiversx/types";
import type { OperationType, TokenAccount } from "@ledgerhq/types-live";
import { CryptoCurrencyIdSchema } from "@domain/entity-currency-crypto";
import { TokenCurrencyIdSchema } from "@domain/entity-currency-token";
import { createFixtureTokenAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { HttpResponse, http, server } from "@tests/server";
import { render, screen } from "@tests/test-renderer";
import Details from "../components/Details/Details";
import { makeMultiversXAccount, ONE_EGLD } from "../__mocks__/account.mock";
import {
  DELEGATION_CONTRACT,
  PROVIDER_NAME,
  PROVIDERS,
  PROVIDERS_URL,
} from "../__mocks__/providers.mock";

const account = makeMultiversXAccount();

const tokenAccount: TokenAccount = createFixtureTokenAccount("01", {
  type: "TokenCurrency",
  id: TokenCurrencyIdSchema.parse("elrond/esdt/4d45582d343535633537"),
  name: "MEX",
  ticker: "MEX",
  units: [{ name: "MEX", code: "MEX", magnitude: 18 }],
  contractAddress: "MEX-455c57",
  parentCurrencyId: CryptoCurrencyIdSchema.parse("elrond"),
  tokenType: "esdt",
});

const makeGenericOperation = (type: OperationType): MultiversXOperation => {
  return {
    ...account.operations[0],
    type,
    contract: undefined,
    extra: { amount: new BigNumber(ONE_EGLD), contract: DELEGATION_CONTRACT },
  };
};

const makeLegacyOperation = (type: OperationType): MultiversXOperation => {
  return {
    ...account.operations[0],
    type,
    contract: DELEGATION_CONTRACT,
    extra: { amount: new BigNumber(ONE_EGLD) },
  };
};

describe("MultiversX operation Details", () => {
  beforeEach(() => {
    server.use(http.get(PROVIDERS_URL, () => HttpResponse.json(PROVIDERS)));
  });

  describe.each([
    ["generic bridge (extra.contract)", makeGenericOperation],
    ["legacy bridge (contract)", makeLegacyOperation],
  ])("on the %s", (_, makeOperation) => {
    it.each<OperationType>(["DELEGATE", "UNDELEGATE", "WITHDRAW_UNBONDED", "REWARD"])(
      "should show the provider of a %s operation",
      async type => {
        render(<Details type={type} account={account} operation={makeOperation(type)} />);

        const providerLabel = await screen.findByText(PROVIDER_NAME);

        expect(providerLabel).toBeVisible();
      },
    );
  });

  it("should render an ESDT operation of a token sub-account", () => {
    const operation: MultiversXOperation = {
      ...account.operations[0],
      type: "OUT",
      accountId: tokenAccount.id,
      extra: {},
    };

    expect(() => {
      render(<Details type="OUT" account={tokenAccount} operation={operation} />);
    }).not.toThrow();
  });
});
