import React from "react";
import type { TFunction } from "i18next";
import { render, screen } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { useTokensData } from "@features/platform-currencies";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { ASA_ID, asaToken } from "@ledgerhq/live-common/families/algorand/__mocks__/asa.mock";
import type { AlgorandAccount, Transaction } from "@ledgerhq/live-common/families/algorand/types";
import AsaSelector from "../fields/AsaSelector";

jest.mock("@features/platform-currencies", () => {
  return {
    ...jest.requireActual("@features/platform-currencies"),
    useTokensData: jest.fn(),
  };
});

const account = createFixtureAccount("01", getCryptoCurrencyById("algorand")) as AlgorandAccount;
const t = ((key: string) => key) as unknown as TFunction;

describe("Algorand AsaSelector", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useTokensData).mockReturnValue({
      data: { tokens: [asaToken], pagination: { nextCursor: "" } },
    } as unknown as ReturnType<typeof useTokensData>);
  });

  it("shows the ASA the transaction references as selected", () => {
    const transaction = {
      family: "algorand",
      mode: "optIn",
      assetReference: ASA_ID,
    } as Transaction;

    render(<AsaSelector account={account} transaction={transaction} t={t} onChange={jest.fn()} />);

    expect(screen.getByText(`- ID ${ASA_ID}`)).toBeVisible();
  });
});
