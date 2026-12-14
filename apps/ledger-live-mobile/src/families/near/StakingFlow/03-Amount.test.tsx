import React from "react";
import BigNumber from "bignumber.js";
import { fireEvent, render, screen, waitFor } from "@tests/test-renderer";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import nearMockBridge from "@ledgerhq/live-common/families/near/bridge/mock";
import type { Transaction } from "@ledgerhq/live-common/families/near/types";
import { ScreenName } from "~/const";
import StakingAmount from "./03-Amount";

const navigate = jest.fn();
const account = {
  ...genAccount("near-staking-amount", { currency: getCryptoCurrencyById("near") }),
  spendableBalance: new BigNumber("1000000000000000000000000"),
  pendingOperations: [],
};

jest.mock("LLM/hooks/useAccountScreen", () => ({
  useAccountScreen: () => ({ account }),
}));
jest.mock("LLM/hooks/useAccountUnit", () => ({
  useAccountUnit: () => ({ code: "NEAR", magnitude: 24, name: "NEAR" }),
}));
jest.mock("~/hooks", () => ({ useSettings: () => ({ locale: "en" }) }));
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: () => nearMockBridge.accountBridge,
}));
jest.mock("~/context/Locale", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    Trans: ({ i18nKey }: { i18nKey: string }) => <Text>{i18nKey}</Text>,
    useTranslation: () => ({
      t: (key: string) => {
        const errorName = key.match(/^errors\.([^.]+)\.title$/)?.[1];
        return errorName ?? key;
      },
    }),
  };
});
jest.mock("@shared/analytics-react", () => ({ TrackScreen: () => null }));
jest.mock("~/components/KeyboardView", () => {
  const { View } = jest.requireActual("react-native");
  return ({ children }: { children: React.ReactNode }) => <View>{children}</View>;
});

function renderScreen() {
  const transaction: Transaction = {
    ...nearMockBridge.accountBridge.createTransaction(account),
    mode: "stake",
    recipient: "validator.near",
  };
  return render(
    <StakingAmount
      navigation={{ navigate } as never}
      route={
        {
          name: ScreenName.NearStakingAmount,
          params: {
            accountId: account.id,
            transaction,
            value: transaction.amount,
            nextScreen: ScreenName.NearStakingValidator,
            validator: { validatorAddress: "validator.near" },
          },
        } as never
      }
    />,
  );
}

describe("NEAR staking amount step", () => {
  beforeEach(() => {
    navigate.mockReset();
  });

  it("should keep an amount above the balance, show the error and block Continue", async () => {
    renderScreen();

    fireEvent.changeText(screen.getByTestId("near-delegation-amount-input"), "2");

    await waitFor(() =>
      expect(screen.getByTestId("send-amount-error")).toHaveTextContent(
        /errors\.NotEnoughBalance\.title/,
      ),
    );
    expect(screen.getByTestId("near-delegation-amount-input").props.value).toBe("2");
    expect(screen.getByTestId("disabled-near-delegation-amount-continue")).toBeDisabled();
  });

  it("should allow Continue for an amount within the balance", async () => {
    renderScreen();

    fireEvent.changeText(screen.getByTestId("near-delegation-amount-input"), "0.5");
    fireEvent.press(await screen.findByTestId("enabled-near-delegation-amount-continue"));

    expect(navigate).toHaveBeenCalledWith(
      ScreenName.NearStakingValidator,
      expect.objectContaining({
        transaction: expect.objectContaining({
          amount: new BigNumber("500000000000000000000000"),
          useAllAmount: false,
        }),
      }),
    );
  });
});
