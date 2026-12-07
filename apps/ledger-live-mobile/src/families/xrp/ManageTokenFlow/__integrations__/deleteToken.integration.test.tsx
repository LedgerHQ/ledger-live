import React from "react";
import BigNumber from "bignumber.js";
import { Text } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { track, trackPage } from "@shared/analytics";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import type { Account, Operation } from "@ledgerhq/types-live";
import { BridgeSyncContext } from "@ledgerhq/live-common/bridge/react/index";
import { getXrpEnabledTokenStandards } from "@ledgerhq/live-common/families/xrp/config";
import type { XrpTokenAccount } from "@ledgerhq/live-common/families/xrp/types";
import { HttpResponse, http, server } from "@tests/server";
import { act, render, screen, waitFor } from "@tests/test-renderer";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import { NavigatorName, ScreenName } from "~/const";
import { component } from "../index";
import {
  XRP_ACCOUNT,
  XRP_IOU_REMOVAL,
  XRP_IOU_TOKEN_ACCOUNT,
  overrideWithAccounts,
} from "../../__mocks__/account.mock";
import { makeMockAccountBridge, makeNamedError, mockStatus } from "../../__mocks__/bridge.mock";
import { xrpIouAsset, xrpIouToken } from "../../__mocks__/currency.mock";

type ExecutorProps = {
  sourceFlow: string;
  analyticsProperties?: Record<string, unknown>;
  intent: { input: { transaction: object }; onResult: (signedOperation: object) => void };
  onIntentJobStateChanged: (state: { type: string; [key: string]: unknown }) => void;
  onIntentJobComplete: () => void;
  onUserCancel: () => void;
};

type UserEvents = ReturnType<typeof render>["user"];

let mockExecutorProps: ExecutorProps | undefined;

// DIE drives a real device connection: the test fires its job states by hand
jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const ReactModule = require("react");
  const { View } = require("react-native");
  return {
    __esModule: true,
    buildDeviceInitializationInput: jest.fn(async () => ({ appName: "XRP" })),
    DeviceIntentExecutor: (props: ExecutorProps) => {
      mockExecutorProps = props;
      const onUserCancel = ReactModule.useRef(props.onUserCancel);
      onUserCancel.current = props.onUserCancel;
      // Like the real executor sheet, it cancels on unmount with the props of its last render
      ReactModule.useEffect(() => () => onUserCancel.current(), []);
      return ReactModule.createElement(View, { testID: "device-intent-executor" });
    },
  };
});

jest.mock("~/datadog", () => {
  return {
    isDatadogEnabled: false,
    initializeDatadogProvider: jest.fn(),
    customErrorEventMapper: jest.fn(),
    customActionEventMapper: jest.fn(),
    customLogEventMapper: jest.fn(),
    viewNamePredicate: jest.fn(),
    broadcastLogger: jest.fn(),
  };
});

jest.mock("@ledgerhq/live-common/families/xrp/config", () => {
  return {
    ...jest.requireActual("@ledgerhq/live-common/families/xrp/config"),
    getXrpEnabledTokenStandards: jest.fn(),
  };
});

const mockAccountBridge = makeMockAccountBridge();

jest.mock("@ledgerhq/live-common/bridge/index", () => {
  const bridgeMock = require("../../__mocks__/bridge.mock");
  return {
    __esModule: true,
    getAccountBridge: () => bridgeMock.makeResolvedAccountBridge(mockAccountBridge),
    getCurrencyBridge: () => bridgeMock.resolvedCurrencyBridge,
  };
});

const OuterStack = createNativeStackNavigator();

const mockSync = jest.fn();

const DELETE_BUTTON = `xrp-manage-asset-delete-${xrpIouToken.id}`;

const XRPL_TESTNET_NODE = "https://s.altnet.rippletest.net:51234";

// useBroadcast waits at least 3 seconds
const BROADCAST_TIMEOUT = { timeout: 10000 };

const EMPTY_BALANCE = { balance: new BigNumber(0), spendableBalance: new BigNumber(0) };

const SIGNED_OPERATION = { operation: XRP_IOU_REMOVAL, signature: "sig" };

function makeAccount(
  tokenAccount: Partial<XrpTokenAccount>,
  pendingOperations: Operation[] = [],
): Account {
  return {
    ...XRP_ACCOUNT,
    pendingOperations,
    subAccounts: [{ ...XRP_IOU_TOKEN_ACCOUNT, ...tokenAccount }],
  };
}

function AccountScreen() {
  return <Text>XRP account screen</Text>;
}

function MainProbe({ route }: Readonly<{ route: { params?: unknown } }>) {
  return <Text testID="main-target">{JSON.stringify(route.params)}</Text>;
}

function renderManageAssets(account: Account) {
  return render(
    <BridgeSyncContext.Provider value={mockSync}>
      <OuterStack.Navigator screenOptions={{ headerShown: false }}>
        <OuterStack.Screen name={NavigatorName.Main} component={MainProbe as never} />
        <OuterStack.Screen name={ScreenName.Account} component={AccountScreen} />
        <OuterStack.Screen name={NavigatorName.XrpManageTokenFlow} component={component} />
      </OuterStack.Navigator>
    </BridgeSyncContext.Provider>,
    {
      navigationInitialState: {
        index: 2,
        routes: [
          { name: NavigatorName.Main },
          { name: ScreenName.Account },
          {
            name: NavigatorName.XrpManageTokenFlow,
            state: {
              index: 0,
              routes: [{ name: ScreenName.XrpManageTokenList, params: { accountId: account.id } }],
            },
          },
        ],
      },
      overrideInitialState: overrideWithAccounts(account),
    },
  );
}

async function confirmDelete(user: UserEvents) {
  const deleteButton = await screen.findByTestId(DELETE_BUTTON);
  await user.press(deleteButton);

  const continueButton = await screen.findByTestId("xrp-delete-token-continue");
  await waitFor(() => expect(continueButton).toBeEnabled());
  await user.press(continueButton);

  await screen.findByTestId("device-intent-executor");
}

function getExecutorProps(): ExecutorProps {
  if (!mockExecutorProps) throw new Error("The device intent executor is not rendered");

  return mockExecutorProps;
}

// Like the real job: the result, then the last state, then the end of the job
function deliverSignature() {
  const { intent, onIntentJobStateChanged } = getExecutorProps();
  act(() => {
    intent.onResult(SIGNED_OPERATION);
    onIntentJobStateChanged({ type: "signed", signedOperation: SIGNED_OPERATION });
  });
}

function signOnDevice() {
  deliverSignature();
  act(() => getExecutorProps().onIntentJobComplete());
}

describe("XRP delete token (integration)", () => {
  const accountWithEmptyToken = makeAccount(EMPTY_BALANCE);
  const accountWithTokenBalance = makeAccount({ balance: new BigNumber(5) });
  const broadcastError = makeNamedError("TransactionBroadcastError");

  beforeEach(() => {
    jest.clearAllMocks();
    mockExecutorProps = undefined;
    jest.mocked(getXrpEnabledTokenStandards).mockReturnValue(["iou", "mpt"]);
    mockStatus(mockAccountBridge, {});
    server.use(
      http.post(XRPL_TESTNET_NODE, () => {
        const info = { validated_ledger: { reserve_base_xrp: 1, reserve_inc_xrp: 0.2 } };

        return HttpResponse.json({ result: { info, status: "success" } });
      }),
    );
  });

  it("disables Delete while a removal of the token is pending, and tells why", async () => {
    const { user } = renderManageAssets(makeAccount(EMPTY_BALANCE, [XRP_IOU_REMOVAL]));

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    expect(deleteButton).toBeDisabled();
    await user.press(screen.getByTestId(`${DELETE_BUTTON}-reason`));

    const reason = await screen.findByText("Removal pending");
    expect(reason).toBeVisible();
    expect(screen.queryByTestId("xrp-delete-token-confirm")).toBeNull();
  });

  it("disables Delete while the token is frozen, and tells why", async () => {
    const frozen = { ...EMPTY_BALANCE, xrpResources: { isLocked: true } };
    const { user } = renderManageAssets(makeAccount(frozen));

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    expect(deleteButton).toBeDisabled();
    await user.press(screen.getByTestId(`${DELETE_BUTTON}-reason`));

    const reason = await screen.findByText("This token is frozen");
    expect(reason).toBeVisible();
  });

  it("disables Delete on an unapproved token that still has a balance, and tells why", async () => {
    const unapproved = {
      balance: new BigNumber(5),
      xrpResources: { isLocked: false, isAuthorized: false },
    };
    const { user } = renderManageAssets(makeAccount(unapproved));

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    expect(deleteButton).toBeDisabled();
    await user.press(screen.getByTestId(`${DELETE_BUTTON}-reason`));

    const reason = await screen.findByText(
      "Your balance must be 0 to remove this asset, and your account isn't approved to send it.",
    );
    expect(reason).toBeVisible();
  });

  it("asks to empty a token balance above 0 before removing it", async () => {
    const { user } = renderManageAssets(accountWithTokenBalance);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);

    const title = await screen.findByText("Unable to remove RLUSD");
    expect(title).toBeVisible();
    expect(
      screen.getByText(
        "Your balance must be 0 to remove this asset. Send or swap your remaining RLUSD first.",
      ),
    ).toBeVisible();
    expect(screen.queryByTestId("xrp-delete-token-continue")).toBeNull();
  });

  it("closes the balance sheet on Got it, and opens it again on Delete", async () => {
    const { user } = renderManageAssets(accountWithTokenBalance);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);
    const gotItButton = await screen.findByText("Got it");
    await user.press(gotItButton);

    await waitFor(() => expect(screen.queryByTestId("xrp-delete-token-blocked")).toBeNull());
    await user.press(screen.getByTestId(DELETE_BUTTON));

    const blockedSheet = await screen.findByTestId("xrp-delete-token-blocked");
    expect(blockedSheet).toBeVisible();
  });

  it("opens the sheet again on Delete when a backdrop close reports the close and the hide at once", async () => {
    const { user } = renderManageAssets(accountWithTokenBalance);

    await user.press(await screen.findByTestId(DELETE_BUTTON));
    await screen.findByTestId("xrp-delete-token-blocked");
    const sheet = screen
      .UNSAFE_getAllByType(QueuedBottomSheet)
      .find(({ props }) => props.testID === "xrp-delete-token-sheet");

    act(() => {
      sheet?.props.onClose();
      sheet?.props.onModalHide();
    });

    await waitFor(() => expect(screen.queryByTestId("xrp-delete-token-blocked")).toBeNull());
    await user.press(screen.getByTestId(DELETE_BUTTON));

    const blockedSheet = await screen.findByTestId("xrp-delete-token-blocked");

    expect(blockedSheet).toBeVisible();
  });

  it("confirms the removal", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);

    const title = await screen.findByText("Remove RLUSD?");
    expect(title).toBeVisible();
    expect(
      await screen.findByText(
        "You will no longer be able to receive this asset. 0.2 XRP will be unlocked to your available balance.",
      ),
    ).toBeVisible();
    await waitFor(() => expect(screen.getByTestId("xrp-delete-token-continue")).toBeEnabled());
  });

  it("shows a coin-xrp refusal and disables Continue", async () => {
    mockStatus(mockAccountBridge, { escrow: makeNamedError("XrpOptOutTokenInEscrow") });
    const { user } = renderManageAssets(accountWithEmptyToken);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);

    const refusal = await screen.findByText("Some of this token is in escrow");
    expect(refusal).toBeVisible();
    expect(
      screen.getByText("Remove the token once the escrow is finished or canceled."),
    ).toBeVisible();
    expect(screen.getByTestId("xrp-delete-token-continue")).toBeDisabled();
  });

  it("keeps a coin-xrp refusal and blocks continuing when the fee is also missing", async () => {
    mockStatus(mockAccountBridge, {
      amount: makeNamedError("NotEnoughSpendableBalance", { minimumAmount: "1.2 XRP" }),
      escrow: makeNamedError("XrpOptOutTokenInEscrow"),
    });
    const { user } = renderManageAssets(accountWithEmptyToken);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);

    const refusal = await screen.findByText("Some of this token is in escrow");
    expect(refusal).toBeVisible();
    expect(screen.getByTestId("xrp-delete-token-continue")).toBeDisabled();
  });

  it("asks for XRP when the account cannot pay the removal fee, and opens the swap", async () => {
    mockStatus(mockAccountBridge, {
      amount: makeNamedError("NotEnoughSpendableBalance", { minimumAmount: "1.2 XRP" }),
    });
    const { user } = renderManageAssets(accountWithEmptyToken);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);
    const continueButton = await screen.findByTestId("xrp-delete-token-continue");
    await waitFor(() => expect(continueButton).toBeEnabled());
    await user.press(continueButton);

    const feeErrorTitle = await screen.findByText("Insufficient balance");
    expect(feeErrorTitle).toBeVisible();
    expect(screen.getByText("You need at least 1.2 XRP to remove this asset.")).toBeVisible();
    expect(screen.queryByTestId("device-intent-executor")).toBeNull();

    await user.press(screen.getByTestId("xrp-delete-token-swap"));

    const swapTarget = await screen.findByTestId("main-target");
    expect(JSON.parse(swapTarget.props.children)).toEqual({
      screen: NavigatorName.Swap,
      params: {
        screen: ScreenName.SwapTab,
        params: { toCurrencyId: XRP_ACCOUNT.currency.id, toAccountId: XRP_ACCOUNT.id },
      },
    });
  });

  it("signs the removal on the device, broadcasts once the job ends, then shows the success sheet", async () => {
    const broadcastSpy = jest.spyOn(mockAccountBridge, "broadcast");
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);

    expect(mockExecutorProps?.sourceFlow).toBe("manage_assets");
    expect(mockExecutorProps?.analyticsProperties).toEqual({
      flow: "xrp_token",
      action: "delete",
      currency: XRP_ACCOUNT.currency.ticker,
      currency_id: XRP_ACCOUNT.currency.id,
      asset: xrpIouToken.ticker,
      token_type: "iou",
    });
    expect(mockExecutorProps?.intent.input.transaction).toMatchObject({
      mode: "optOut",
      ...xrpIouAsset,
    });
    deliverSignature();
    await act(() => jest.advanceTimersByTimeAsync(100));
    expect(broadcastSpy).not.toHaveBeenCalled();
    act(() => getExecutorProps().onIntentJobComplete());

    const title = await screen.findByText(
      "RLUSD was removed from your account.",
      {},
      BROADCAST_TIMEOUT,
    );
    expect(title).toBeVisible();
    expect(screen.getByText("You can add it back anytime.")).toBeVisible();
    expect(broadcastSpy).toHaveBeenCalledTimes(1);
    expect(broadcastSpy).toHaveBeenCalledWith(
      expect.objectContaining({ signedOperation: SIGNED_OPERATION }),
    );
    expect(screen.getByTestId(DELETE_BUTTON)).toBeDisabled();

    await user.press(screen.getByText("Got it"));

    const accountScreen = await screen.findByText("XRP account screen");
    expect(accountScreen).toBeVisible();
  });

  it("syncs the account once the removal is broadcast, not before", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);
    await confirmDelete(user);

    expect(mockSync).not.toHaveBeenCalled();

    signOnDevice();
    await screen.findByText("RLUSD was removed from your account.", {}, BROADCAST_TIMEOUT);

    expect(mockSync).toHaveBeenCalledTimes(1);
    expect(mockSync).toHaveBeenCalledWith({
      type: "SYNC_ONE_ACCOUNT",
      priority: 10,
      accountId: XRP_ACCOUNT.id,
      reason: "transaction-flow-confirmation",
    });
  });

  it("closes the device sheet and shows the broadcast in progress, so the removal cannot be signed again", async () => {
    const broadcastSpy = jest.spyOn(mockAccountBridge, "broadcast");
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    signOnDevice();

    const broadcasting = await screen.findByTestId("xrp-delete-token-broadcasting");
    expect(broadcasting).toBeVisible();
    expect(screen.getByText("Your transaction is being processed")).toBeVisible();
    expect(screen.queryByTestId("device-intent-executor")).toBeNull();
    const title = await screen.findByText(
      "RLUSD was removed from your account.",
      {},
      BROADCAST_TIMEOUT,
    );
    expect(title).toBeVisible();
    expect(broadcastSpy).toHaveBeenCalledTimes(1);
  });

  it("tracks the result sheet shown after the broadcast", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    signOnDevice();
    await screen.findByText("RLUSD was removed from your account.", {}, BROADCAST_TIMEOUT);

    const pageNames = jest
      .mocked(trackPage)
      .mock.calls.filter(([page]) => page.category === "XrpManageTokenFlow")
      .map(([page]) => page.name);

    expect(pageNames).toEqual([
      "ManageToken",
      "DeleteConfirm",
      "DeleteBroadcasting",
      "DeleteSuccess",
    ]);
  });

  it("shows a failed broadcast that may still go through, then confirms again on Try again", async () => {
    jest.spyOn(mockAccountBridge, "broadcast").mockRejectedValueOnce(broadcastError);
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    signOnDevice();

    const title = await screen.findByText("Failed to remove asset", {}, BROADCAST_TIMEOUT);
    expect(title).toBeVisible();
    expect(screen.getByText("Transaction Broadcast Unsuccessfull")).toBeVisible();
    expect(
      screen.getByText(
        "Your transaction may have failed. Please wait a moment then check the transaction history before trying again.",
      ),
    ).toBeVisible();
    expect(screen.queryByTestId("device-intent-executor")).toBeNull();

    await user.press(screen.getByTestId("xrp-delete-token-retry"));

    const confirmSheet = await screen.findByTestId("xrp-delete-token-confirm");
    expect(confirmSheet).toBeVisible();
    expect(screen.queryByTestId("device-intent-executor")).toBeNull();
    await user.press(screen.getByTestId("xrp-delete-token-continue"));

    const executor = await screen.findByTestId("device-intent-executor");
    expect(executor).toBeVisible();
  });

  it("shows a failure before signing without the broadcast warning", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValueOnce(new Error("No device"));
    const { user } = renderManageAssets(accountWithEmptyToken);

    const deleteButton = await screen.findByTestId(DELETE_BUTTON);
    await user.press(deleteButton);
    const continueButton = await screen.findByTestId("xrp-delete-token-continue");
    await waitFor(() => expect(continueButton).toBeEnabled());
    await user.press(continueButton);

    const title = await screen.findByText("Failed to remove asset");
    expect(title).toBeVisible();
    expect(screen.queryByTestId("xrp-delete-token-broadcast-error")).toBeNull();
  });

  it("tracks a signing error by name", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    act(() => {
      getExecutorProps().onIntentJobStateChanged({
        type: "error",
        error: makeNamedError("TransportStatusError"),
        retry: jest.fn(),
      });
    });

    const errorEvents = jest
      .mocked(track)
      .mock.calls.filter(([event]) => event === "error_displayed");
    expect(errorEvents).toEqual([
      [
        "error_displayed",
        {
          flow: "xrp_token",
          action: "delete",
          currency: XRP_ACCOUNT.currency.ticker,
          currency_id: XRP_ACCOUNT.currency.id,
          asset: xrpIouToken.ticker,
          token_type: "iou",
          step: "SIGNATURE",
          message_id: "TransportStatusError",
          message_type: "error",
        },
      ],
    ]);
  });

  it("cancels on the device, and opens the confirmation again on Delete", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    act(() => getExecutorProps().onUserCancel());

    await waitFor(() => expect(screen.queryByTestId("device-intent-executor")).toBeNull());
    await user.press(screen.getByTestId(DELETE_BUTTON));

    const confirmSheet = await screen.findByTestId("xrp-delete-token-confirm");
    expect(confirmSheet).toBeVisible();
  });

  it("keeps the flow open when the device sheet is closed during the broadcast", async () => {
    const { user } = renderManageAssets(accountWithEmptyToken);

    await confirmDelete(user);
    signOnDevice();
    act(() => getExecutorProps().onUserCancel());

    const title = await screen.findByText(
      "RLUSD was removed from your account.",
      {},
      BROADCAST_TIMEOUT,
    );
    expect(title).toBeVisible();
  });
});
