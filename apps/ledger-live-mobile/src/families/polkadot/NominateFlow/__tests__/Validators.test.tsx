import BigNumber from "bignumber.js";
import React from "react";
import { Platform } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  PolkadotNomination,
  PolkadotValidator,
} from "@ledgerhq/live-common/families/polkadot/types";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import { NavigatorName, ScreenName } from "~/const";
import NominateSelectValidator from "../01-Validators";

const HEADER_HEIGHT = 120;
const MAX_NOMINATIONS = 16;

type MockStatus = { errors: Record<string, Error>; warnings: Record<string, Error> };

const namedError = (name: string): Error => Object.assign(new Error(name), { name });

const mockAccount = {
  type: "Account",
  id: "polkadot-account",
  currency: getCryptoCurrencyById("polkadot"),
  polkadotResources: {
    nominations: [] as PolkadotNomination[],
    lockedBalance: new BigNumber(0),
  },
};
const mockBridgeState = {
  transaction: { family: "polkadot", mode: "nominate", validators: [] as string[] },
  status: { errors: {}, warnings: {} } as MockStatus,
  bridgePending: false,
};
const mockPreload = {
  minimumBondBalance: "0",
  sortedValidators: [] as PolkadotValidator[],
};

jest.mock("LLM/hooks/useAccountScreen", () => ({
  useAccountScreen: () => ({ account: mockAccount, parentAccount: undefined }),
}));

jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: () => ({
    createTransaction: () => mockBridgeState.transaction,
    updateTransaction: (transaction: object, patch: object) => ({ ...transaction, ...patch }),
  }),
}));

jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction", () => ({
  __esModule: true,
  default: () => ({
    transaction: mockBridgeState.transaction,
    setTransaction: jest.fn(),
    status: mockBridgeState.status,
    bridgePending: mockBridgeState.bridgePending,
    bridgeError: null,
  }),
}));

jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  usePolkadotPreloadData: () => ({
    staking: null,
    validators: mockPreload.sortedValidators,
    minimumBondBalance: mockPreload.minimumBondBalance,
  }),
  useSortedValidators: () => mockPreload.sortedValidators,
}));

jest.mock("../../SendRowsFee", () => () => null);
jest.mock("../../components/FlowErrorBottomModal", () => () => null);
jest.mock("../../components/NominationDrawer", () => () => null);

const validator = (address: string, identity: string, isElected: boolean): PolkadotValidator =>
  ({
    address,
    identity,
    isElected,
    commission: new BigNumber(0.05),
    nominatorsCount: 10,
    isOversubscribed: false,
    totalBonded: new BigNumber(0),
    selfBonded: new BigNumber(0),
    rewardPoints: null,
  }) as PolkadotValidator;

const nomination = (address: string, status: PolkadotNomination["status"]): PolkadotNomination =>
  ({ address, value: new BigNumber(0), status, isRegistered: true }) as PolkadotNomination;

const renderScreen = (navigation: object = { navigate: jest.fn() }) =>
  render(
    <NominateSelectValidator
      navigation={navigation as never}
      route={
        {
          name: ScreenName.PolkadotNominateSelectValidators,
          params: { accountId: mockAccount.id },
        } as never
      }
    />,
  );

describe("Polkadot nominate validators", () => {
  beforeEach(() => {
    mockAccount.polkadotResources.nominations = [];
    mockBridgeState.transaction = { family: "polkadot", mode: "nominate", validators: [] };
    mockBridgeState.status = { errors: {}, warnings: {} };
    mockBridgeState.bridgePending = false;
    mockPreload.minimumBondBalance = "0";
    mockPreload.sortedValidators = [];
  });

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

  it("groups validators into my nominations, elected and unelected sections", () => {
    mockAccount.polkadotResources.nominations = [nomination("addr-nominated", "active")];
    mockPreload.sortedValidators = [
      validator("addr-nominated", "Nominated validator", true),
      validator("addr-elected", "Elected validator", true),
      validator("addr-waiting", "Waiting validator", false),
    ];

    renderScreen();

    expect(screen.getByText("My nominations")).toBeOnTheScreen();
    expect(screen.getByText("Elected validators")).toBeOnTheScreen();
    expect(screen.getByText("Unelected validators")).toBeOnTheScreen();
    expect(screen.getByText("Nominated validator")).toBeOnTheScreen();
    expect(screen.getByText("Elected validator")).toBeOnTheScreen();
    expect(screen.getByText("Waiting validator")).toBeOnTheScreen();
    expect(screen.queryByText(/No validators found/)).not.toBeOnTheScreen();
  });

  it("warns when the bonded balance is too low and nominees stopped validating", () => {
    mockPreload.minimumBondBalance = "10000000000";
    mockAccount.polkadotResources.nominations = [nomination("addr-gone", null)];

    renderScreen();

    expect(screen.getByText(/a minimum of .+ is required/)).toBeOnTheScreen();
    expect(screen.getByText(/You have nominated 1 addresses/)).toBeOnTheScreen();
  });

  it("offers to clear existing nominations when no validator is selected", () => {
    mockAccount.polkadotResources.nominations = [nomination("addr-nominated", "active")];
    mockBridgeState.status = {
      errors: { validators: namedError("PolkadotValidatorsRequired") },
      warnings: {},
    };
    const pop = jest.fn();
    const navigation = { navigate: jest.fn(), getParent: () => ({ pop }) };

    renderScreen(navigation);
    fireEvent.press(screen.getByText("Clear nominations instead"));

    expect(pop).toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.PolkadotSimpleOperationFlow, {
      screen: ScreenName.PolkadotSimpleOperationStarted,
      params: { mode: "chill", accountId: mockAccount.id },
    });
  });

  it("shows the transaction error instead of the selection count", () => {
    mockBridgeState.status = { errors: { amount: namedError("NotEnoughBalance") }, warnings: {} };

    renderScreen();

    expect(screen.getByText("Sorry, insufficient funds")).toBeOnTheScreen();
    expect(screen.queryByText(/out of 16 selected/)).not.toBeOnTheScreen();
  });

  it("shows the transaction warning instead of the selection count", () => {
    mockBridgeState.status = {
      errors: {},
      warnings: { amount: namedError("PolkadotAllFundsWarning") },
    };

    renderScreen();

    expect(
      screen.getByText("Ensure you have enough balance left for future transaction fees"),
    ).toBeOnTheScreen();
  });

  it("shows a full selection and the network loading label while the bridge is pending", () => {
    mockBridgeState.transaction = {
      family: "polkadot",
      mode: "nominate",
      validators: Array.from({ length: MAX_NOMINATIONS }, (_, index) => `addr-${index}`),
    };
    mockBridgeState.bridgePending = true;

    renderScreen();

    expect(screen.getByText("16 out of 16 selected")).toBeOnTheScreen();
    expect(screen.getByText("Loading network fees...")).toBeOnTheScreen();
    expect(screen.queryByText("Continue")).not.toBeOnTheScreen();
  });
});
