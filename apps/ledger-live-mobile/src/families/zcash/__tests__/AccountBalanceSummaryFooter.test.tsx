import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { NavigatorName, ScreenName } from "~/const";
import AccountBalanceSummaryFooter from "../AccountBalanceSummaryFooter";
import { setZcashShieldedFlagInFirebase } from "~/hooks/__tests__/zcashShieldedFlagState";

jest.mock("@features/platform-feature-flags", () =>
  require("~/hooks/__tests__/zcashShieldedFlagState").featureFlagsModuleWithFirebaseValue(),
);

const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const account = genAccount("zcash-footer", { currency: getCryptoCurrencyById("zcash") });

const renderFooter = (flag: boolean) => {
  setZcashShieldedFlagInFirebase(flag);
  return render(<AccountBalanceSummaryFooter account={account} />);
};

describe("Zcash AccountBalanceSummaryFooter", () => {
  beforeEach(() => mockNavigate.mockClear());

  it("renders the enable button and opens the flow on press", async () => {
    const { user } = renderFooter(true);

    await user.press(screen.getByTestId("zcash-enable-private-balance-button"));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.ZcashActivationFlow, {
      screen: ScreenName.ZcashActivationBirthday,
      params: { accountId: account.id },
    });
  });

  it("renders nothing when the flag is off", () => {
    renderFooter(false);

    expect(screen.queryByTestId("zcash-enable-private-balance-button")).toBeNull();
  });

  it.each([
    [false, false],
    [true, true],
  ])(
    "returns content to the legacy account screen only when the entry shows (flag %s)",
    (flag, expected) => {
      // The legacy account screen calls the footer as a function and checks the result.
      function LegacyCaller() {
        const footer = AccountBalanceSummaryFooter({ account });
        return footer ? <Text>earn-section</Text> : null;
      }
      setZcashShieldedFlagInFirebase(flag);
      render(<LegacyCaller />);

      expect(screen.queryByText("earn-section") !== null).toBe(expected);
    },
  );
});
