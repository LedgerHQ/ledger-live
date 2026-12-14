import React, { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { addPendingOperation } from "@ledgerhq/live-common/account/index";
import {
  getWalletApiIdFromAccountId,
  setWalletApiIdForAccountId,
} from "@ledgerhq/live-common/wallet-api/converters";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import type { Operation, OperationType } from "@ledgerhq/types-live";
import { act, render, screen } from "@tests/test-renderer";
import { updateAccountWithUpdater } from "~/actions/accounts";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, NavigatorName, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import OperationDetails from "~/screens/OperationDetails";
import { useOperationDetailsHandlers } from "../hooks/useOperationDetailsHandlers";

const DEPOSIT_HASH = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";

const generated = genAccount("earn-deposit-account", {
  currency: getCryptoCurrencyById("ethereum"),
  operationsSize: 3,
});
const account = { ...generated, blockHeight: 1000 };

function deposit(type: OperationType, blockHeight: number | null): Operation {
  return {
    ...account.operations[0],
    id: `${account.id}-${DEPOSIT_HASH}-${type}`,
    hash: DEPOSIT_HASH,
    type,
    blockHeight,
  };
}

const Base = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

const liveApp: { handlers?: WalletAPICustomHandlers; goBack?: () => void } = {};

async function openOperationDetails(transactionHash: string) {
  await liveApp.handlers?.["custom.openOperationDetails"](
    { params: { accountId: getWalletApiIdFromAccountId(account.id), transactionHash } } as never,
    {} as never,
    {},
  );
}

function EarnLiveAppScreen() {
  const handlers = useOperationDetailsHandlers();
  const navigation = useNavigation();
  const [step, setStep] = useState(1);
  useEffect(() => {
    liveApp.handlers = handlers;
    liveApp.goBack = () => navigation.goBack();
  }, [handlers, navigation]);
  return (
    <Pressable testID="earn-next-step" onPress={() => setStep(current => current + 1)}>
      <Text>{`Earn step ${step}`}</Text>
    </Pressable>
  );
}

function renderEarnLiveApp() {
  return render(
    <Base.Navigator id={BASE_NAVIGATOR_ID} screenOptions={{ headerShown: false }}>
      <Base.Screen name={NavigatorName.Earn} component={EarnLiveAppScreen} />
      <Base.Screen name={ScreenName.OperationDetails} component={OperationDetails} />
    </Base.Navigator>,
    {
      overrideInitialState: (state: State): State => ({
        ...state,
        accounts: { ...state.accounts, active: [account] },
      }),
    },
  );
}

const hidden = { includeHiddenElements: true };

beforeEach(() => {
  setWalletApiIdForAccountId(account.id);
});

describe("custom.openOperationDetails", () => {
  it("should open the details of a deposit broadcast just before, and follow its confirmation", async () => {
    const { store } = renderEarnLiveApp();

    await act(async () => {
      store.dispatch(
        updateAccountWithUpdater({
          accountId: account.id,
          updater: current => addPendingOperation(current, deposit("OUT", null)),
        }),
      );
      await openOperationDetails(DEPOSIT_HASH);
    });

    expect(await screen.findByTestId("operationDetails-identifier")).toBeOnTheScreen();
    expect(screen.queryByTestId("operation-details-text-confirmed")).toBeNull();

    act(() => {
      store.dispatch(
        updateAccountWithUpdater({
          accountId: account.id,
          updater: current => ({
            ...current,
            operations: [deposit("FEES", 1), ...current.operations],
            pendingOperations: [],
          }),
        }),
      );
    });

    expect(await screen.findByTestId("operation-details-text-confirmed")).toBeOnTheScreen();
  });

  it("should go back to the live app where the user left it", async () => {
    const { user } = renderEarnLiveApp();
    await user.press(screen.getByTestId("earn-next-step"));
    expect(screen.getByText("Earn step 2")).toBeOnTheScreen();

    await act(() => openOperationDetails(account.operations[0].hash));
    expect(await screen.findByTestId("operation-details-scroll-view")).toBeOnTheScreen();

    act(() => liveApp.goBack?.());

    expect(screen.queryByTestId("operation-details-scroll-view", hidden)).toBeNull();
    expect(screen.getByText("Earn step 2")).toBeOnTheScreen();
  });

  it("should reject with OperationDetailsOperationNotFound and stay on the live app", async () => {
    renderEarnLiveApp();

    await expect(openOperationDetails(DEPOSIT_HASH)).rejects.toMatchObject({
      name: "OperationDetailsOperationNotFound",
    });
    expect(screen.queryByTestId("operation-details-scroll-view", hidden)).toBeNull();
  });
});
