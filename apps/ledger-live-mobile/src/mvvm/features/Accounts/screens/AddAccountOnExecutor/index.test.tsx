import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AddAccountFlowProps } from "@features/flow-account-add";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { track } from "@shared/analytics";
import { act, render } from "@tests/test-renderer";
import { connectAccounts, syncDiscoveredAccounts } from "~/config/account-data-setup";
import { prepareCurrency } from "~/bridge/cache";
import { replaceAccounts } from "~/actions/accounts";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { NavigatorName, ScreenName } from "~/const";
import AddAccountOnExecutor from ".";
import type { Props } from "./useAddAccountOnExecutorViewModel";

type FlowProps = AddAccountFlowProps<unknown, string>;

const mockFlow = jest.fn<void, [FlowProps]>();

jest.mock("@features/flow-account-add", () => ({
  AddAccount: (props: FlowProps) => {
    mockFlow(props);
    return null;
  },
}));

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useFocusEffect: (effect: () => void) => jest.requireActual("react").useEffect(effect, [effect]),
}));

jest.mock("@react-navigation/elements", () => ({
  ...jest.requireActual("@react-navigation/elements"),
  useHeaderHeight: () => HEADER_HEIGHT,
}));

jest.mock("~/config/account-data-setup", () => ({
  ...jest.requireActual("~/config/account-data-setup"),
  syncDiscoveredAccounts: jest.fn(),
}));

jest.mock("~/bridge/cache", () => ({
  prepareCurrency: jest.fn().mockResolvedValue(null),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("~/components/ModalLock", () => ({ __esModule: true, default: () => null }));

const SOURCE = "MADSource";
const HEADER_HEIGHT = 100;
const bitcoin = getCryptoCurrencyById("bitcoin");
const aleo = getCryptoCurrencyById("aleo");
const canton = getCryptoCurrencyById("canton_network");
const account = genAccount("bitcoin-1", { currency: bitcoin });
const CANTON_PUBLIC_KEY = "a1b2c3d4";
const cantonAccount = (isOnboarded: boolean) =>
  ({
    ...genAccount("canton-1", { currency: canton }),
    cantonResources: { isOnboarded, publicKey: CANTON_PUBLIC_KEY },
  }) as unknown as Account;

function setup(params: Partial<Props["route"]["params"]> = {}, readOnlyModeEnabled = false) {
  const parentGoBack = jest.fn();
  const parentReplace = jest.fn();
  const parentDispatch = jest.fn();
  const navigation = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    isFocused: jest.fn(() => true),
    getState: jest.fn(() => ({ key: "add-accounts-stack" })),
    getParent: () => ({
      goBack: parentGoBack,
      replace: parentReplace,
      dispatch: parentDispatch,
      getState: () => ({ routes: [] }),
    }),
  };
  const route = { params: { currency: bitcoin, ...params } };
  const rendered = render(
    <AddAccountOnExecutor {...({ navigation, route } as unknown as Props)} />,
    {
      overrideInitialState: state => ({
        ...state,
        modularDrawer: { ...state.modularDrawer, source: SOURCE },
        settings: { ...state.settings, readOnlyModeEnabled },
      }),
    },
  );
  connectAccounts(rendered.store);
  return { ...rendered, navigation, parentGoBack, parentReplace };
}

function flowProps(): FlowProps {
  const props = mockFlow.mock.lastCall?.[0];
  if (!props) throw new Error("The new Add Account flow is not mounted");
  return props;
}

function holdAccount(store: ReturnType<typeof setup>["store"]) {
  act(() => {
    store.dispatch(replaceAccounts([account as Account]));
  });
  return fromLegacyAccount(account as Account);
}

describe("AddAccountOnExecutor", () => {
  beforeEach(() => {
    mockFlow.mockReset();
    jest.mocked(track).mockReset();
  });

  it("mounts the flow with the caller, the currency and the app's account data", () => {
    setup();

    const props = flowProps();
    expect(props.currency.id).toBe("bitcoin");
    expect(props.sourceFlow).toBe(SOURCE);
    expect(props.isToken).toBe(false);
    expect(props.device).toEqual({ inline: false });
    expect(props.lock).toBeDefined();
    expect(props.scanRules).toBeDefined();
  });

  it("runs the flow for the parent currency of a token", () => {
    setup({
      currency: { type: "TokenCurrency", parentCurrencyId: "bitcoin" } as never,
      createTokenAccount: true,
    });

    expect(flowProps().currency.id).toBe("bitcoin");
    expect(flowProps().isToken).toBe(true);
  });

  it("shows the added accounts, tagged with the new flow", () => {
    const { store, parentReplace } = setup();
    const descriptor = holdAccount(store);

    act(() => flowProps().onComplete([{ descriptor }] as never));

    expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
      screen: ScreenName.AddAccountsSuccess,
      params: expect.objectContaining({
        accountsToAdd: [expect.objectContaining({ id: account.id })],
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    });
  });

  it("tracks the accounts added as the new flow", () => {
    const { store } = setup();
    const descriptor = holdAccount(store);

    act(() => flowProps().onComplete([{ descriptor }] as never));

    expect(track).toHaveBeenCalledWith(
      "account_added",
      expect.objectContaining({
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        currency: bitcoin.name,
        amount: 1,
      }),
    );
  });

  it("opens the warning screen with the account the wallet already holds empty", () => {
    const { store, parentReplace } = setup();
    const descriptor = holdAccount(store);

    act(() => flowProps().onAlreadyEmpty?.(descriptor));

    expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
      screen: ScreenName.AddAccountsWarning,
      params: expect.objectContaining({
        emptyAccount: expect.objectContaining({ id: account.id }),
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    });
  });

  it("opens the warning screen with the reason nothing could be added", () => {
    const { parentReplace } = setup();

    act(() => flowProps().onCannotAdd?.("No accounts to add", "NO_ASSOCIATED_ACCOUNTS"));

    expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
      screen: ScreenName.AddAccountsWarning,
      params: expect.objectContaining({
        currency: bitcoin,
        cannotAddMessage: "No accounts to add",
        cannotAddReason: "NO_ASSOCIATED_ACCOUNTS",
        addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      }),
    });
  });

  it("leaves when the held account cannot be found", () => {
    const { navigation, parentReplace } = setup();

    act(() => flowProps().onAlreadyEmpty?.(fromLegacyAccount(account as Account)));

    expect(parentReplace).not.toHaveBeenCalled();
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("does not open the next screen once the screen was removed, but still tracks the accounts added", () => {
    const { store, unmount, parentReplace } = setup();
    const descriptor = holdAccount(store);
    const { onComplete } = flowProps();

    unmount();
    onComplete([{ descriptor }] as never);

    expect(parentReplace).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith("account_added", expect.anything());
  });

  it("does not open the warning screen once the screen was removed", () => {
    const { store, unmount, parentReplace } = setup();
    const descriptor = holdAccount(store);
    const { onAlreadyEmpty, onCannotAdd } = flowProps();

    unmount();
    onAlreadyEmpty?.(descriptor);
    onCannotAdd?.("The scan could not finish");

    expect(parentReplace).not.toHaveBeenCalled();
  });

  it("consumes a failure to prepare the currency ahead of time", () => {
    const catchFailure = jest.fn();
    jest.mocked(prepareCurrency).mockReturnValueOnce({ catch: catchFailure } as never);

    setup();

    expect(catchFailure).toHaveBeenCalledTimes(1);
    expect(flowProps().currency.id).toBe("bitcoin");
  });

  it("describes a connection to the flow as a model and a transport", () => {
    setup();

    expect(
      flowProps().toDevice?.({
        connectedDevice: { modelId: "stax", type: "USB" },
      } as never),
    ).toEqual({ modelId: "stax", transport: "usb" });
  });

  it("opens the name editor on a found account", () => {
    const { navigation } = setup();
    const onRename = jest.fn();

    act(() => flowProps().editAccountName?.("Bitcoin 1", onRename));

    expect(navigation.navigate).toHaveBeenCalledWith(NavigatorName.AccountSettings, {
      screen: ScreenName.EditAccountName,
      params: { draftName: "Bitcoin 1", onDraftNameChange: onRename },
    });
  });

  it("goes back and tells the caller when the user leaves the flow", () => {
    const onCloseNavigation = jest.fn();
    const { navigation } = setup({ onCloseNavigation });

    act(() => flowProps().onCancel());

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).toHaveBeenCalledTimes(1);
  });

  it("tells the caller the user left, without navigating, once the screen was removed", () => {
    const onCloseNavigation = jest.fn();
    const { unmount, navigation } = setup({ onCloseNavigation });
    const { onCancel } = flowProps();

    unmount();
    onCancel();

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  it("does not go back when the flow cancels after another screen took focus", () => {
    const onCloseNavigation = jest.fn();
    const { navigation } = setup({ onCloseNavigation });
    navigation.isFocused.mockReturnValue(false);

    act(() => flowProps().onCancel());

    expect(onCloseNavigation).toHaveBeenCalledTimes(1);
    expect(navigation.goBack).not.toHaveBeenCalled();
  });

  describe("on a family that opts into the executor", () => {
    it("shows the family's intro and continue variant before the scan", () => {
      setup({ currency: aleo });

      expect(flowProps().ConnectedIntro).toBeDefined();
      expect(flowProps().continueVariant).toBe("share-view-key");
    });

    it("hands the accounts that need onboarding over to the family onboarding, skipping the success screen", async () => {
      const synced = cantonAccount(false);
      jest.mocked(syncDiscoveredAccounts).mockResolvedValueOnce([synced]);
      const { parentReplace } = setup({ currency: canton });
      const { add, onComplete } = flowProps();

      let result: Awaited<ReturnType<typeof add>>;
      await act(async () => {
        result = await add([{ descriptor: fromLegacyAccount(synced) }] as never);
      });
      act(() => onComplete([{ descriptor: fromLegacyAccount(synced) }] as never));

      expect(result!).toEqual({ added: 0 });
      expect(parentReplace).toHaveBeenCalledTimes(1);
      expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.CantonOnboardAccount,
        params: {
          accountsToAdd: [synced],
          currency: canton,
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        },
      });
    });

    it("forwards account renames to the onboarding screen", async () => {
      const synced = cantonAccount(false);
      jest.mocked(syncDiscoveredAccounts).mockResolvedValueOnce([synced]);
      const { parentReplace } = setup({ currency: canton });

      await act(async () => {
        await flowProps().add([
          { descriptor: fromLegacyAccount(synced), name: "Savings" },
        ] as never);
      });

      expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.CantonOnboardAccount,
        params: {
          accountsToAdd: [synced],
          currency: canton,
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
          renamings: { [synced.id]: "Savings" },
        },
      });
    });

    it("rejects the add instead of opening the onboarding once the screen was removed", async () => {
      const synced = cantonAccount(false);
      jest.mocked(syncDiscoveredAccounts).mockResolvedValueOnce([synced]);
      const { unmount, parentReplace } = setup({ currency: canton });
      const { add } = flowProps();

      unmount();

      await expect(add([{ descriptor: fromLegacyAccount(synced) }] as never)).rejects.toThrow(
        "closed before the onboarding handoff",
      );
      expect(parentReplace).not.toHaveBeenCalled();
    });

    it("adds the accounts directly when they are already onboarded", async () => {
      const synced = cantonAccount(true);
      jest.mocked(syncDiscoveredAccounts).mockResolvedValueOnce([synced]);
      const { parentReplace } = setup({ currency: canton });
      const descriptor = fromLegacyAccount(synced);
      const { add, onComplete } = flowProps();

      await act(async () => {
        await add([{ descriptor }] as never);
      });
      act(() => onComplete([{ descriptor }] as never));

      expect(parentReplace).not.toHaveBeenCalledWith(
        NavigatorName.AddAccounts,
        expect.objectContaining({ screen: ScreenName.CantonOnboardAccount }),
      );
      expect(parentReplace).toHaveBeenCalledWith(NavigatorName.AddAccounts, {
        screen: ScreenName.AddAccountsSuccess,
        params: expect.anything(),
      });
    });
  });

  describe("in read-only mode", () => {
    it("does not mount the flow", () => {
      setup({}, true);

      expect(mockFlow).not.toHaveBeenCalled();
    });

    it("returns to the caller once the user gives up on the device", () => {
      const onCloseNavigation = jest.fn();
      const { parentGoBack } = setup({ onCloseNavigation }, true);

      expect(onCloseNavigation).toHaveBeenCalledTimes(1);
      expect(parentGoBack).toHaveBeenCalledTimes(1);
    });

    it("stays on the flow when a device is connected", () => {
      const onCloseNavigation = jest.fn();
      const { parentGoBack } = setup({ onCloseNavigation });

      expect(onCloseNavigation).not.toHaveBeenCalled();
      expect(parentGoBack).not.toHaveBeenCalled();
    });
  });
});
