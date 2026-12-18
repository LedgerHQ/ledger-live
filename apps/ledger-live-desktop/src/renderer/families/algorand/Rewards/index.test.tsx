import React from "react";
import { render, screen } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import type { AlgorandAccount } from "@ledgerhq/live-common/families/algorand/types";
import Rewards from "./index";

const account: AlgorandAccount = createFixtureAccount("01", getCryptoCurrencyById("algorand"));

describe("algorand Rewards", () => {
  it("renders nothing for an account without family resources", () => {
    render(<Rewards account={account} parentAccount={null} />);

    expect(screen.queryByText("Claim rewards")).toBeNull();
  });
});
