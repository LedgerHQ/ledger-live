import BigNumber from "bignumber.js";
import React from "react";
import { Platform } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render, screen } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import { ScreenName } from "~/const";
import NominateSelectValidator from "../01-Validators";

const HEADER_HEIGHT = 120;

const mockAccount = {
  type: "Account",
  id: "polkadot-account",
  currency: getCryptoCurrencyById("polkadot"),
  polkadotResources: { nominations: [], lockedBalance: new BigNumber(0) },
};
const mockTransaction = { family: "polkadot", mode: "nominate", validators: [] };

jest.mock("LLM/hooks/useAccountScreen", () => ({
  useAccountScreen: () => ({ account: mockAccount, parentAccount: undefined }),
}));

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: () => ({
    createTransaction: () => mockTransaction,
    updateTransaction: (transaction: object, patch: object) => ({ ...transaction, ...patch }),
  }),
}));

jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () => ({
  __esModule: true,
  default: () => ({
    transaction: mockTransaction,
    setTransaction: jest.fn(),
    status: { errors: {}, warnings: {} },
    bridgePending: false,
    bridgeError: null,
  }),
}));

jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  usePolkadotPreloadData: () => ({ staking: null, validators: [], minimumBondBalance: "0" }),
  useSortedValidators: () => [],
}));

jest.mock("../../SendRowsFee", () => () => null);
jest.mock("../../components/FlowErrorBottomModal", () => () => null);
jest.mock("../../components/NominationDrawer", () => () => null);

describe("Polkadot nominate validators with the keyboard open", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps Continue above the Android keyboard", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const showKeyboard = mockKeyboardEvents();
    render(
      <HeaderHeightContext.Provider value={HEADER_HEIGHT}>
        <NominateSelectValidator
          navigation={{ navigate: jest.fn() } as never}
          route={
            {
              name: ScreenName.PolkadotNominateSelectValidators,
              params: { accountId: mockAccount.id },
            } as never
          }
        />
      </HeaderHeightContext.Provider>,
    );

    const keyboardLift = await keyboardLiftAround(
      screen.getByText("Continue"),
      showKeyboard,
      HEADER_HEIGHT,
    );

    expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
  });
});
