import { renderHook, withFlagOverrides } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { State } from "~/reducers/types";
import { NavigatorName, ScreenName } from "~/const";
import useAssetActions from "./useAssetActions";
import { getCustomSendFlow } from "~/screens/SendFunds/utils/customSendFlow";
import { aleoTokenCurrency } from "~/families/aleo/__mocks__/currency.mock";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
  useRoute: () => ({ name: "Asset", key: "asset-key", params: {} }),
}));

jest.mock("@ledgerhq/live-common/exchange/swap/hooks/index", () => ({
  useFetchCurrencyAll: () => ({ data: [] }),
}));

jest.mock("~/generated/accountActions", () => ({
  __esModule: true,
  default: {
    aleo: {
      getAdditionalAssetActions: jest.fn(() => [{ id: "custom-action", label: "Custom" }]),
    },
  },
}));

jest.mock("~/screens/SendFunds/utils/customSendFlow", () => ({
  getCustomSendFlow: jest.fn(() => null),
}));
const mockGetCustomSendFlow = jest.mocked(getCustomSendFlow);
const currencyAleo = getCryptoCurrencyById("aleo");
const ALEO_ACCOUNT_1 = genAccount("asset-actions-aleo-1", {
  currency: currencyAleo,
  operationsSize: 3,
});
const ALEO_ACCOUNT_2 = genAccount("asset-actions-aleo-2", {
  currency: currencyAleo,
  operationsSize: 3,
});

const withSingleAccount = (state: State): State => ({
  ...state,
  settings: { ...state.settings, readOnlyModeEnabled: false },
  accounts: { active: [ALEO_ACCOUNT_1] },
});

const withTwoAccounts = (state: State): State => ({
  ...state,
  settings: { ...state.settings, readOnlyModeEnabled: false },
  accounts: { active: [ALEO_ACCOUNT_1, ALEO_ACCOUNT_2] },
});

const withNewSendFlowFor = (families: string[], withAccounts = withSingleAccount) =>
  withFlagOverrides(
    { newSendFlow: { enabled: true, params: { families, excludedCurrencyIds: [] } } },
    withAccounts,
  );

describe("useAssetActions - custom send flow", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockGetCustomSendFlow.mockClear();
    mockGetCustomSendFlow.mockReturnValue(null);
  });

  it("opens the new send flow for a single account when it is enabled for the family", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withNewSendFlowFor(["aleo"]) },
    );

    result.current.mainActions.find(a => a.id === "send")?.customHandler?.();

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.SendFlow, {
      params: expect.objectContaining({ account: ALEO_ACCOUNT_1 }),
    });
  });

  it("uses buildSendEntrypoint for a single account when the new send flow is disabled for the family", () => {
    mockGetCustomSendFlow.mockReturnValue({
      screens: [],
      buildSendEntrypoint: jest.fn(() => ({
        screen: ScreenName.AleoSendBalanceSelection,
        params: {},
      })),
    });

    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withNewSendFlowFor(["evm"]) },
    );

    result.current.mainActions.find(a => a.id === "send")?.customHandler?.();

    expect(mockNavigate).toHaveBeenCalledWith(
      NavigatorName.SendFunds,
      expect.objectContaining({ screen: ScreenName.AleoSendBalanceSelection }),
    );
  });

  it("uses SendSelectRecipient for a single account when there is no custom flow", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withNewSendFlowFor(["evm"]) },
    );

    result.current.mainActions.find(a => a.id === "send")?.customHandler?.();

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.SendFunds, {
      screen: ScreenName.SendSelectRecipient,
      params: expect.objectContaining({ accountId: ALEO_ACCOUNT_1.id }),
    });
  });

  it("uses SendCoin with selectedCurrency when there is no single default account", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1, ALEO_ACCOUNT_2] }),
      { overrideInitialState: withTwoAccounts },
    );

    const sendAction = result.current.mainActions.find(a => a.id === "send");

    expect(sendAction?.navigationParams?.[1]).toMatchObject({
      screen: ScreenName.SendCoin,
      params: expect.objectContaining({ selectedCurrency: currencyAleo }),
    });
  });

  it("uses SendCoin when there is no single default account even if the new send flow is enabled", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1, ALEO_ACCOUNT_2] }),
      { overrideInitialState: withNewSendFlowFor(["aleo"], withTwoAccounts) },
    );

    const sendAction = result.current.mainActions.find(a => a.id === "send");

    expect(sendAction?.navigationParams?.[1]).toMatchObject({ screen: ScreenName.SendCoin });
  });

  it("resolves family from the parent currency when currency is a token", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: aleoTokenCurrency, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withSingleAccount },
    );

    expect(result.current.mainActions).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "custom-action" })]),
    );
  });

  it("includes additional family actions from getAdditionalAssetActions", () => {
    const { result } = renderHook(
      () => useAssetActions({ currency: currencyAleo, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withSingleAccount },
    );

    expect(result.current.mainActions).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "custom-action" })]),
    );
  });

  it("omits send and receive for a family that disables them (hypercore)", () => {
    const currencyHypercore = getCryptoCurrencyById("hypercore");

    const { result } = renderHook(
      () => useAssetActions({ currency: currencyHypercore, accounts: [ALEO_ACCOUNT_1] }),
      { overrideInitialState: withSingleAccount },
    );

    expect(result.current.mainActions.find(a => a.id === "send")).toBeUndefined();
    expect(result.current.mainActions.find(a => a.id === "receive")).toBeUndefined();
  });
});
