import { renderHook, act, withFlagOverrides } from "@tests/test-renderer";
import { useDeviceNavigation } from "../useDeviceNavigation";
import { hasCurrencyRegionCheck } from "@ledgerhq/live-common/bridge/generic-coin-framework/regionRestriction";
import {
  arbitrumToken,
  mockBtcCryptoCurrency,
} from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { NavigationProp } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";
import { ModularDrawerStep } from "../../types";
import { State } from "~/reducers/types";
import BigNumber from "bignumber.js";
import type { Account, AccountLike, TokenAccount } from "@ledgerhq/types-live";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { TokenCurrency } from "@domain/entity-currency-token";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";

const mockNavigate = jest.fn();
const mockNavigation: Partial<NavigationProp<Record<string, never>>> = {
  navigate: mockNavigate,
};

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => mockNavigation,
  NavigationContainer: ({ children }: { children: React.ReactNode }) => children,
}));

// A known device: add account opens the device list, not the read-only sheet.
const withDevice = (state: State): State => ({
  ...state,
  settings: { ...state.settings, readOnlyModeEnabled: false },
});

// The add account opener acts at once when the region answer for the currency is already known.
beforeAll(() =>
  Promise.all(
    [mockBtcCryptoCurrency, ...["arbitrum", "aleo"].map(getCryptoCurrencyById)].map(
      hasCurrencyRegionCheck,
    ),
  ),
);

describe("useDeviceNavigation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("navigates to device with a crypto currency", () => {
    const onClose = jest.fn();
    const resetSelection = jest.fn();
    const onAccountSelected = jest.fn();
    const { result, store } = renderHook(
      () => useDeviceNavigation({ onClose, resetSelection, onAccountSelected }),
      {
        overrideInitialState: withDevice,
      },
    );

    const crypto = mockBtcCryptoCurrency;
    act(() => result.current.navigateToDeviceWithCurrency(crypto));

    expect(onClose).toHaveBeenCalled();
    expect(resetSelection).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalled();
    expect(store.getState().modularDrawer.step).toBe(ModularDrawerStep.Asset);
  });

  it("calls onSilentClose instead of onClose when provided", () => {
    const onClose = jest.fn();
    const onSilentClose = jest.fn();
    const resetSelection = jest.fn();
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () => useDeviceNavigation({ onClose, onSilentClose, resetSelection, onAccountSelected }),
      {
        overrideInitialState: withDevice,
      },
    );

    act(() => result.current.navigateToDeviceWithCurrency(mockBtcCryptoCurrency));

    expect(onSilentClose).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("navigates to device with a token currency (uses parent)", () => {
    const onClose = jest.fn();
    const resetSelection = jest.fn();
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () => useDeviceNavigation({ onClose, resetSelection, onAccountSelected }),
      {
        overrideInitialState: withDevice,
      },
    );

    const token = arbitrumToken;
    act(() => result.current.navigateToDeviceWithCurrency(token));

    expect(mockNavigate).toHaveBeenCalled();
  });

  it("navigates to device with inline flow", () => {
    const onClose = jest.fn();
    const resetSelection = jest.fn();
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () => useDeviceNavigation({ onClose, resetSelection, onAccountSelected }),
      {
        overrideInitialState: (state: State) => ({
          ...withDevice(state),
          modularDrawer: { ...state.modularDrawer, flow: "receive" },
        }),
      },
    );

    act(() => result.current.navigateToDeviceWithCurrency(mockBtcCryptoCurrency));

    expect(mockNavigate).toHaveBeenCalled();
    const callArgs = mockNavigate.mock.calls[0];
    expect(callArgs[1].params.inline).toBe(true);
  });

  it("navigates to device with non-inline flow", () => {
    const onClose = jest.fn();
    const resetSelection = jest.fn();
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () => useDeviceNavigation({ onClose, resetSelection, onAccountSelected }),
      {
        overrideInitialState: (state: State) => ({
          ...withDevice(state),
          modularDrawer: { ...state.modularDrawer, flow: "add_account" },
        }),
      },
    );

    act(() => result.current.navigateToDeviceWithCurrency(mockBtcCryptoCurrency));

    expect(mockNavigate).toHaveBeenCalled();
    const callArgs = mockNavigate.mock.calls[0];
    expect(callArgs[1].params.inline).toBe(false);
  });
});

const pairedDevice = {
  id: "device-id",
  name: "Ledger Nano X",
  deviceModelId: "nanoX",
  transport: "rnble",
};

const onExecutor = (
  flow: string,
  excludedCurrencyIds: string[],
  enabled = true,
  knownDevices = [pairedDevice],
) =>
  withFlagOverrides(
    { addAccountDeviceIntent: { enabled, params: { excludedCurrencyIds } } },
    (state: State): State => ({
      ...withDevice(state),
      modularDrawer: { ...state.modularDrawer, flow },
      knownDevices: { knownDevices } as State["knownDevices"],
    }),
  );

const navigateTo = (
  overrideInitialState: (state: State) => State,
  currency: CryptoOrTokenCurrency = mockBtcCryptoCurrency,
) => {
  const { result } = renderHook(
    () =>
      useDeviceNavigation({
        onClose: jest.fn(),
        resetSelection: jest.fn(),
        onAccountSelected: jest.fn(),
      }),
    { overrideInitialState },
  );
  act(() => result.current.navigateToDeviceWithCurrency(currency));
  return mockNavigate.mock.calls[0];
};

describe("useDeviceNavigation with Add Account on the executor", () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the executor flow for a currency that is not excluded", () => {
    const [navigator, target] = navigateTo(onExecutor("add_account", []));

    expect(navigator).toBe(NavigatorName.AddAccounts);
    expect(target).toMatchObject({
      screen: ScreenName.AddAccountOnExecutor,
      params: { currency: mockBtcCryptoCurrency, createTokenAccount: false },
    });
  });

  it("runs a token on the executor through its parent currency", () => {
    const parent = getCryptoCurrencyById(arbitrumToken.parentCurrencyId);

    const [, target] = navigateTo(onExecutor("add_account", []), arbitrumToken);

    expect(target).toMatchObject({
      screen: ScreenName.AddAccountOnExecutor,
      params: { currency: parent, createTokenAccount: true },
    });
  });

  it("shows the device list first when no device is paired", () => {
    const [navigator, target] = navigateTo(onExecutor("add_account", [], true, []));

    expect(navigator).toBe(NavigatorName.DeviceSelection);
    expect(target).toMatchObject({
      screen: ScreenName.SelectDevice,
      params: { currency: mockBtcCryptoCurrency, addAccountOnExecutor: true },
    });
  });

  it.each([
    ["the flag is off", onExecutor("add_account", [], false)],
    ["the currency is excluded", onExecutor("add_account", [mockBtcCryptoCurrency.id])],
    ["the flow is inline", onExecutor("receive", [])],
  ])("keeps the device list when %s", (_, overrideInitialState) => {
    const [navigator, target] = navigateTo(overrideInitialState);

    expect(navigator).toBe(NavigatorName.DeviceSelection);
    expect(target).toMatchObject({ screen: ScreenName.SelectDevice });
  });
});

// The two ARC-22 stablecoins in the production swap whitelist. Aleo token sync is off
// (`enableTokens: false`), so neither ever has a sub-account: selecting one always makes the
// drawer build an empty token account on the fly, exactly like the desktop drawer does.
const makeArc22Token = (id: string, ticker: string, programId: string): TokenCurrency =>
  ({
    type: "TokenCurrency",
    id: `aleo/arc22/${id}`,
    name: ticker,
    ticker,
    contractAddress: programId,
    parentCurrencyId: getCryptoCurrencyById("aleo").id,
    tokenType: "arc22",
    units: [{ name: ticker, code: ticker, magnitude: 6 }],
  }) as TokenCurrency;

describe("useDeviceNavigation - Aleo ARC-22 token with no sub-account", () => {
  const aleoAccount: Account = genAccount("aleo-1", { currency: getCryptoCurrencyById("aleo") });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  /** Picks `token` in the drawer, then replays the device flow success with `aleoAccount`. */
  function selectTokenThenAddAccount(token: TokenCurrency) {
    const onAccountSelected = jest.fn();
    const { result } = renderHook(
      () =>
        useDeviceNavigation({ onClose: jest.fn(), resetSelection: jest.fn(), onAccountSelected }),
      {
        overrideInitialState: withDevice,
      },
    );

    act(() => result.current.navigateToDeviceWithCurrency(token));

    const { onSuccess } = mockNavigate.mock.calls[0][1].params;
    act(() => onSuccess({ scannedAccounts: [aleoAccount], selected: [aleoAccount] }));

    expect(onAccountSelected).toHaveBeenCalledTimes(1);
    return onAccountSelected.mock.calls[0] as [AccountLike, Account | undefined];
  }

  it.each([
    ["USAD", makeArc22Token("usad", "USAD", "usad_stablecoin.aleo")],
    ["USDCx", makeArc22Token("usdcx", "USDCx", "usdcx_stablecoin.aleo")],
  ])("hands back a token account with no transparentBalance for %s", (_ticker, token) => {
    const [account, parent] = selectTokenThenAddAccount(token);

    expect(account.type).toBe("TokenAccount");
    expect((account as TokenAccount).token.id).toBe(token.id);
    expect(parent).toBe(aleoAccount);
    // The shape the crash hinged on: the sync never ran, so the family field is simply absent.
    expect(account).not.toHaveProperty("transparentBalance");
  });

  it.each([
    ["USAD", makeArc22Token("usad", "USAD", "usad_stablecoin.aleo")],
    ["USDCx", makeArc22Token("usdcx", "USDCx", "usdcx_stablecoin.aleo")],
  ])("hands the wallet-api a zero spendable balance for %s", (_ticker, token) => {
    const [account] = selectTokenThenAddAccount(token);

    expect(BigNumber.isBigNumber(account.spendableBalance)).toBe(true);
    expect(account.spendableBalance).toEqual(new BigNumber(0));
  });
});
