import { Linking } from "react-native";
import { act } from "@testing-library/react-native";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { accountsSlice, legacyAccountsSynced, AccountIdSchema } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { cryptoAssetsApi } from "@domain/api-currency-token";
import { renderHook } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useReceiveDevToolTrigger } from "./useReceiveDevToolTrigger";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const ethereum = getCryptoCurrencyById("ethereum");
const ethAccount = genAccount("receive-devtool-eth", { currency: ethereum, subAccountsCount: 0 });

const descriptor = fromLegacyAccount(ethAccount);
const accountUUID = computeAccountUUID(descriptor);
const accountEntries = accountsSlice.reducer(
  undefined,
  legacyAccountsSynced([
    { descriptor, accountUUID, legacyId: AccountIdSchema.parse(ethAccount.id) },
  ]),
);

const renderTrigger = () =>
  renderHook(() => useReceiveDevToolTrigger(), {
    overrideInitialState: state => ({
      ...state,
      accountEntries,
    }),
  });

describe("useReceiveDevToolTrigger", () => {
  beforeEach(() => jest.clearAllMocks());

  it("opens the receive confirmation of the asset's token account with its parent", async () => {
    const { result, store } = renderTrigger();
    await act(async () => {
      await store.dispatch(
        cryptoAssetsApi.util.upsertQueryData("findTokenById", { id: usdcToken.id }, usdcToken),
      );
      await result.current.onReceive({ accountUUID, assetId: usdcToken.id });
    });

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.ReceiveFunds, {
      screen: ScreenName.ReceiveConfirmation,
      params: {
        parentId: ethAccount.id,
        currency: usdcToken,
        accountId: ethAccount.id,
        hideBackButton: true,
      },
    });
  });

  it("opens the receive confirmation of the main account for its coin", async () => {
    const { result } = renderTrigger();

    await act(async () => result.current.onReceive({ accountUUID, assetId: "ethereum" }));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.ReceiveFunds, {
      screen: ScreenName.ReceiveConfirmation,
      params: {
        parentId: undefined,
        currency: ethereum,
        accountId: ethAccount.id,
        hideBackButton: true,
      },
    });
  });

  it("opens nothing for an unknown account", async () => {
    const { result } = renderTrigger();

    await act(async () =>
      result.current.onReceive({ accountUUID: "unknown", assetId: "ethereum" }),
    );

    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("opens the receive asset selection drawer", () => {
    const { result, store } = renderTrigger();

    act(() => result.current.onPickAsset());

    expect(store.getState().modularDrawer).toMatchObject({
      isOpen: true,
      enableAccountSelection: true,
    });
  });

  it("opens the deeplink as the OS would", () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { result } = renderTrigger();

    act(() => result.current.onOpenDeeplink("ledgerwallet://receive?currency=ethereum"));

    expect(openURL).toHaveBeenCalledWith("ledgerwallet://receive?currency=ethereum");
  });
});
