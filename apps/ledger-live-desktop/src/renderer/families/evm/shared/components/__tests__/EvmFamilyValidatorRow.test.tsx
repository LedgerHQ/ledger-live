import React from "react";
import { fireEvent } from "@testing-library/react";
import { render, screen } from "tests/testSetup";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { StakingValidatorItem } from "@ledgerhq/live-common/families/evm/staking/types";
import { openURL } from "~/renderer/linking";
import EvmFamilyValidatorRow from "../EvmFamilyValidatorRow";

jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));

const validator: StakingValidatorItem = {
  validatorAddress: "0x773DfB1512494Ed8Bc6CEcc9Fbd596cCe9E29cf0",
  name: "Validator",
  votingPower: 1,
  commission: 0.05,
  estimatedYearlyRewardsRate: 0.04,
  tokens: "0",
};

describe("EvmFamilyValidatorRow external link", () => {
  beforeEach(() => jest.mocked(openURL).mockClear());

  it.each([
    [
      "somnia",
      "https://explorer.somnia.network/validators/0x773dfb1512494ed8bc6cecc9fbd596cce9e29cf0",
    ],
    ["sei_evm", "https://seistream.app/validators/0x773dfb1512494ed8bc6cecc9fbd596cce9e29cf0"],
  ])("opens the validator page of %s", (id, expected) => {
    const currency = getCryptoCurrencyById(id);
    render(
      <EvmFamilyValidatorRow currency={currency} validator={validator} unit={currency.units[0]} />,
    );

    fireEvent.click(screen.getByText("Validator"));

    expect(openURL).toHaveBeenCalledWith(expected);
  });

  it("falls back to the address page when the currency has no validator page", () => {
    const currency = getCryptoCurrencyById("ethereum");
    render(
      <EvmFamilyValidatorRow currency={currency} validator={validator} unit={currency.units[0]} />,
    );

    fireEvent.click(screen.getByText("Validator"));

    expect(openURL).toHaveBeenCalledWith(
      expect.stringContaining("/0x773DfB1512494Ed8Bc6CEcc9Fbd596cCe9E29cf0"),
    );
  });
});
