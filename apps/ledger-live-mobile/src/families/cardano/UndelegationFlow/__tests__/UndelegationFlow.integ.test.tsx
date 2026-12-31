import { track, trackPage } from "@shared/analytics";
import React from "react";
import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createBridges } from "@ledgerhq/coin-cardano/bridge";
import { BridgeSyncContext } from "@ledgerhq/live-common/bridge/react/context";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { cardanoTestnetCoinConfig } from "@ledgerhq/coin-cardano/fixtures/config";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import type { CardanoSigner } from "@ledgerhq/coin-cardano/signer";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation } from "@ledgerhq/types-live";
import { act, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { server } from "@tests/server";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { NavigatorName } from "~/const";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";
import AccountDetailDelegations from "../../AccountDetailDelegations";
import CardanoDelegations from "../../Delegations";
import { component as UndelegationFlow } from "../index";

const mockGetAccountBridge = jest.fn();
const mockNotifyFlowCompleted = jest.fn();

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("LLM/features/NotificationsPrompt", () => ({
  useNotificationsPrompt: () => ({ notifyFlowCompleted: mockNotifyFlowCompleted }),
}));

jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/index"),
  getAccountBridge: () => mockGetAccountBridge(),
}));

jest.mock("@ledgerhq/live-common/promise", () => ({
  ...jest.requireActual("@ledgerhq/live-common/promise"),
  execAndWaitAtLeast: (_ms: number, run: () => Promise<unknown>) => run(),
}));

jest.mock("~/components/SelectDevice2", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ onSelect }: { onSelect: (device: object) => void }) => (
      <Pressable
        testID="select-device"
        onPress={() => onSelect({ deviceId: "device-1", modelId: "nanoX", wired: false })}
      >
        <Text>Device</Text>
      </Pressable>
    ),
  };
});

type DeviceActionProps = {
  request: { account: unknown; transaction: unknown };
  device: { deviceId: string };
  onResult: (result: unknown) => void;
};

// Stands for the connected device: signs through the real Cardano bridge.
jest.mock("~/components/DeviceAction", () => {
  const { Pressable, Text } = jest.requireActual("react-native");
  const DeviceAction = ({ request, device, onResult }: DeviceActionProps) => {
    const sign = async () => {
      const bridge = await mockGetAccountBridge();
      bridge.signOperation({ ...request, deviceId: device.deviceId }).subscribe({
        next: (event: { type: string; signedOperation?: unknown }) => {
          if (event.type === "signed") onResult({ signedOperation: event.signedOperation });
        },
        error: (transactionSignError: Error) => onResult({ transactionSignError }),
      });
    };
    return (
      <Pressable testID="sign-on-device" onPress={sign}>
        <Text>Sign</Text>
      </Pressable>
    );
  };
  return { __esModule: true, default: DeviceAction };
});

const ABSTAIN_HEX = "2";
const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";

const signer = {
  getAddress: jest.fn(),
  getPublicKey: jest.fn(),
  getAppVersion: jest.fn(),
  sign: jest.fn(),
};
const broadcast = jest.fn();

const Stack = createNativeStackNavigator();
const AccountScreen = () => {
  const [account] = useSelector(accountsSelector);
  return <CardanoDelegations account={account} />;
};
const VoteAccountScreen = () => {
  const [account] = useSelector(accountsSelector);
  return <AccountDetailDelegations account={account} />;
};
const TestNavigator = ({ screen: Account = AccountScreen }: { screen?: React.ComponentType }) => (
  <QueryClientProvider client={new QueryClient()}>
    <Stack.Navigator>
      <Stack.Screen name="Account" component={Account} />
      <Stack.Screen
        name={NavigatorName.CardanoUndelegationFlow}
        component={UndelegationFlow}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  </QueryClientProvider>
);

type Delegation = NonNullable<CardanoAccount["cardanoResources"]["delegation"]>;

const delegationWith = (over: Partial<Delegation> = {}) =>
  getDelegationFixture({ rewards: new BigNumber(5e6), ...over });

const createAccount = (
  delegation: Partial<Delegation> = {},
  fields: Partial<CardanoAccount> = {},
): CardanoAccount => {
  const account = getCardanoAccountFixture({ delegation: delegationWith(delegation) });
  return {
    ...account,
    currency: getCryptoCurrencyById("cardano_testnet"),
    cardanoResources: { ...account.cardanoResources, protocolParams: getProtocolParamsFixture() },
    ...fields,
  };
};

const withoutDelegation = (): CardanoAccount => {
  const account = createAccount();
  return {
    ...account,
    cardanoResources: { ...account.cardanoResources, delegation: undefined },
  };
};

const pendingOperation = { id: "op", hash: "other", type: "OUT", date: new Date() } as Operation;

const openUndelegation = async (account: CardanoAccount) => {
  const rendered = render(<TestNavigator />, {
    overrideInitialState: (state: State) => ({
      ...state,
      accounts: { ...state.accounts, active: [account] },
    }),
  });
  await rendered.user.press(await screen.findByTestId("cardano-delegation-row"));
  await rendered.user.press(await screen.findByText("Undelegate"));
  return rendered;
};

const openFromVoteBlock = async (action: string, account: CardanoAccount) => {
  const rendered = render(<TestNavigator screen={VoteAccountScreen} />, {
    overrideInitialState: (state: State) => {
      const withFlag = withFlagOverrides({ cardanoVoteDelegation: { enabled: true } })(state);
      return { ...withFlag, accounts: { ...withFlag.accounts, active: [account] } };
    },
  });
  await rendered.user.press(await screen.findByText(action));
  return rendered;
};
type Rendered = Awaited<ReturnType<typeof openUndelegation>>;

const updateStoredAccount = ({ store }: Rendered, update: Partial<CardanoAccount>) =>
  act(async () => {
    store.dispatch(
      updateAccountWithUpdater({
        accountId: accountsSelector(store.getState())[0].id,
        updater: account => ({ ...account, ...update }),
      }),
    );
  });

const FUNDS_ERROR = "Please ensure you have enough funds to pay for fees";
const STOP_SENT = /any vote delegation ends and your deposit returns/;
const NO_POOL = { poolId: undefined };
const DEPOSIT_MESSAGE = /This deregisters your stake key and returns the deposit/;
const VOTE_ENDS = "This also ends your vote delegation.";
const VOTE_MAY_END = /If your vote delegation is still in effect/;
const PREPARE_RECOVERY_REASON = /Recovering your deposit withdraws your staking rewards/;
const PREPARE_CONTINUE = "cardano-prepare-undelegation-continue";
const UNDELEGATE_CONTINUE = "enabled-delegation-undelegate-continue";

const continueToDevice = async ({ user }: Rendered, testID: string) => {
  await waitFor(() => expect(screen.getByTestId(testID)).toBeEnabled());
  await user.press(screen.getByTestId(testID));
  await user.press(await screen.findByTestId("select-device"));
};

const sign = async ({ user }: Rendered) => user.press(await screen.findByTestId("sign-on-device"));

const signedTransaction = (call = 0) => signer.sign.mock.calls[call][0].transaction;

const abstainVote = expect.objectContaining({
  type: "VOTE_DELEGATION",
  params: expect.objectContaining({ dRep: { type: "ABSTAIN" } }),
});

describe("Cardano undelegation flow", () => {
  jest.setTimeout(30_000);

  beforeEach(() => {
    jest.clearAllMocks();
    signer.getAppVersion.mockResolvedValue({ major: 7, minor: 1, patch: 4 });
    signer.sign.mockResolvedValue({ txHashHex: "", witnesses: [] });
    broadcast
      .mockReset()
      .mockImplementation(({ signedOperation }) =>
        Promise.resolve({ ...signedOperation.operation, hash: "tx-hash" }),
      );
    const { accountBridge } = createBridges(
      ((_deviceId: string, fn: (s: CardanoSigner) => unknown) => fn(signer)) as never,
      {
        config: () =>
          Promise.resolve({ ...cardanoTestnetCoinConfig, maxFeesWarning: 5e6, maxFeesError: 10e6 }),
        logger: () => {},
      },
    );
    const bridge = { ...accountBridge, broadcast };
    mockGetAccountBridge.mockReturnValue(
      Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge }),
    );
    server.use(
      http.get("*/v1/network/info", () =>
        HttpResponse.json({ protocolParams: getProtocolParamsFixture() }),
      ),
    );
  });

  it.each([
    ["no vote delegation", { dRepHex: undefined }],
    ["a retired DRep", { dRepHex: DREP_HEX, dRepRetired: true }],
  ])("should send only an Abstain vote when the account has %s", async (_name, delegation) => {
    const rendered = await openUndelegation(createAccount(delegation));

    expect(await screen.findByText(/Undelegating withdraws your staking rewards/)).toBeVisible();
    expect(await screen.findByText(/^0\.\d+ .*ADA$/)).toBeVisible();
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
    const { certificates, outputs, withdrawals } = signedTransaction();
    expect(certificates).toEqual([abstainVote]);
    expect(withdrawals).toHaveLength(0);
    expect(outputs).toEqual([
      expect.objectContaining({
        destination: expect.objectContaining({ isDeviceOwnedAddress: true }),
      }),
    ]);
    await waitFor(() =>
      expect(accountsSelector(rendered.store.getState())[0].pendingOperations).toEqual([
        expect.objectContaining({ type: "DELEGATE_VOTE", hash: "tx-hash" }),
      ]),
    );
  });

  it.each([
    ["an effective vote", { dRepHex: ABSTAIN_HEX }, 1],
    ["an unknown DRep status", { dRepHex: DREP_HEX }, 1],
    ["no rewards", { dRepHex: undefined, rewards: new BigNumber(0) }, 0],
  ])("should undelegate directly with %s", async (_name, delegation, withdrawalCount) => {
    const rendered = await openUndelegation(createAccount(delegation));

    expect(await screen.findByTestId("undelegation-message")).toBeVisible();
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("You have successfully undelegated your assets")).toBeVisible();
    const { certificates, withdrawals } = signedTransaction();
    expect(certificates).toEqual([
      expect.objectContaining({ type: expect.stringMatching(/DEREGISTRATION/) }),
    ]);
    expect(withdrawals).toHaveLength(withdrawalCount);
  });

  it.each([
    ["the preparation", { dRepHex: undefined }, PREPARE_CONTINUE],
    ["the undelegation", { dRepHex: ABSTAIN_HEX }, "disabled-delegation-undelegate-continue"],
  ])("should show a network error on the summary of %s", async (_name, delegation, testID) => {
    server.use(
      http.get("*/v1/network/info", () =>
        HttpResponse.json({ error: "backend is down" }, { status: 500 }),
      ),
    );
    await openUndelegation(createAccount(delegation));

    expect(await screen.findByText(/backend is down/)).toBeVisible();
    expect(screen.getByTestId(testID)).toBeDisabled();
  });

  it.each([
    ["cannot pay the fee", 1000],
    ["would have no ADA left to undelegate", 1e6],
  ])("should keep Continue off when the account %s", async (_name, amount) => {
    const account = createAccount();
    account.cardanoResources.utxos[0].amount = new BigNumber(amount);
    await openUndelegation(account);

    expect(await screen.findByText(/deposit/i)).toBeVisible();
    expect(screen.getByTestId(PREPARE_CONTINUE)).toBeDisabled();
  });

  it("should send no second vote while a transaction waits for confirmation", async () => {
    await openUndelegation(createAccount({}, { pendingOperations: [pendingOperation] }));

    expect(await screen.findByText("A transaction is waiting for confirmation")).toBeVisible();
    expect(screen.getByTestId(PREPARE_CONTINUE)).toBeDisabled();
  });

  it("should warn about another fee when the history already contains an Abstain vote", async () => {
    const vote = {
      ...pendingOperation,
      type: "DELEGATE_VOTE",
      extra: { voteTarget: { type: "abstain" } },
    } as Operation;
    await openUndelegation(createAccount({}, { operations: [vote] }));

    expect(await screen.findByText("Your history already contains an Abstain vote")).toBeVisible();
    await waitFor(() => expect(screen.getByTestId(PREPARE_CONTINUE)).toBeEnabled());
  });

  it("should switch to the undelegation when a sync shows the vote", async () => {
    const account = createAccount();
    const rendered = await openUndelegation(account);
    expect(await screen.findByTestId(PREPARE_CONTINUE)).toBeVisible();

    await updateStoredAccount(rendered, createAccount({ dRepHex: ABSTAIN_HEX }));

    expect(await screen.findByTestId("undelegation-message")).toBeVisible();
    expect(screen.queryByTestId(PREPARE_CONTINUE)).toBeNull();
  });

  it("should recover when a sync shows the vote before its transaction", async () => {
    const pendingOperations = [pendingOperation];
    const rendered = await openUndelegation(createAccount({}, { pendingOperations }));
    expect(await screen.findByText("A transaction is waiting for confirmation")).toBeVisible();

    await updateStoredAccount(
      rendered,
      createAccount({ dRepHex: ABSTAIN_HEX }, { pendingOperations }),
    );
    expect(await screen.findByTestId("undelegation-message")).toBeVisible();
    await updateStoredAccount(rendered, { pendingOperations: [] });

    await waitFor(() => expect(screen.getByTestId(UNDELEGATE_CONTINUE)).toBeEnabled());
  });

  it("should leave the device step when a pending operation appears before signing", async () => {
    const rendered = await openUndelegation(createAccount());
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await screen.findByTestId("sign-on-device");

    await updateStoredAccount(rendered, { pendingOperations: [pendingOperation] });

    expect(await screen.findByText("A transaction is waiting for confirmation")).toBeVisible();
    expect(screen.queryByTestId("sign-on-device")).toBeNull();
    expect(signer.sign).not.toHaveBeenCalled();
  });

  it("should leave the device step and withdraw the new amount when the rewards change", async () => {
    const rendered = await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await screen.findByTestId("sign-on-device");

    await updateStoredAccount(
      rendered,
      createAccount({ dRepHex: ABSTAIN_HEX, rewards: new BigNumber(7e6) }),
    );

    expect(await screen.findByTestId("undelegation-message")).toBeVisible();
    expect(screen.queryByTestId("sign-on-device")).toBeNull();
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);
    expect(await screen.findByText("You have successfully undelegated your assets")).toBeVisible();
    expect(signedTransaction().withdrawals[0].amount).toBe("7000000");
  });

  it("should ask for a new review when the rewards change during the device selection", async () => {
    const rendered = await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));
    await waitFor(() => expect(screen.getByTestId(UNDELEGATE_CONTINUE)).toBeEnabled());
    await rendered.user.press(screen.getByTestId(UNDELEGATE_CONTINUE));
    await screen.findByTestId("select-device");

    await updateStoredAccount(
      rendered,
      createAccount({ dRepHex: ABSTAIN_HEX, rewards: new BigNumber(7e6) }),
    );
    await rendered.user.press(screen.getByTestId("select-device"));

    expect(await screen.findByText(/^7 .*ADA$/)).toBeVisible();
    expect(screen.queryByTestId("sign-on-device")).toBeNull();
    expect(signer.sign).not.toHaveBeenCalled();
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);
    expect(await screen.findByText("You have successfully undelegated your assets")).toBeVisible();
    expect(signedTransaction().withdrawals[0].amount).toBe("7000000");
  });

  it("should block the undelegation when a sync removes the delegation on the summary", async () => {
    const rendered = await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));
    expect(await screen.findByTestId("undelegation-message")).toBeVisible();

    await updateStoredAccount(rendered, withoutDelegation());

    expect(await screen.findByText("Retry")).toBeVisible();
    expect(screen.getByText("Cancel")).toBeVisible();
    expect(screen.queryByTestId("undelegation-message")).toBeNull();
    expect(screen.getByTestId("disabled-delegation-undelegate-continue")).toBeDisabled();
  });

  it("should keep the success screen when a sync removes the delegation", async () => {
    const rendered = await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);
    expect(await screen.findByText("You have successfully undelegated your assets")).toBeVisible();

    await updateStoredAccount(rendered, withoutDelegation());

    expect(screen.getByText("You have successfully undelegated your assets")).toBeVisible();
  });

  it("should finish a signed preparation when the account changes during the broadcast", async () => {
    let completeBroadcast = () => {};
    broadcast.mockImplementation(
      ({ signedOperation }) =>
        new Promise(resolve => {
          completeBroadcast = () => resolve({ ...signedOperation.operation, hash: "tx-hash" });
        }),
    );
    const rendered = await openUndelegation(createAccount());
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await sign(rendered);
    await waitFor(() => expect(broadcast).toHaveBeenCalledTimes(1));

    await updateStoredAccount(rendered, { pendingOperations: [pendingOperation] });
    expect(screen.queryByTestId(PREPARE_CONTINUE)).toBeNull();
    await act(async () => completeBroadcast());

    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
    expect(broadcast).toHaveBeenCalledTimes(1);
  });

  it("should go back to the prepare step on retry", async () => {
    signer.sign.mockRejectedValueOnce(new Error("device failure"));
    const rendered = await openUndelegation(createAccount());
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await sign(rendered);

    await rendered.user.press(await screen.findByText("Retry"));
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
  });

  it("should offer to prepare when the undelegation with an unknown vote is rejected", async () => {
    broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
    const rendered = await openUndelegation(createAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);

    await rendered.user.press(await screen.findByText("Prepare undelegation"));
    await continueToDevice(rendered, PREPARE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
    expect(signedTransaction(1).certificates).toEqual([abstainVote]);
  });

  it("should not offer to replace an unknown vote when the broadcast times out", async () => {
    broadcast.mockRejectedValueOnce(new Error("timeout of 30000ms exceeded"));
    const rendered = await openUndelegation(createAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Retry")).toBeVisible();
    expect(screen.queryByText("Prepare undelegation")).toBeNull();
  });

  it.each([
    ["the vote is effective", { dRepHex: ABSTAIN_HEX }],
    ["the account has no rewards", { dRepHex: DREP_HEX, rewards: new BigNumber(0) }],
  ])("should not offer to prepare a rejected undelegation when %s", async (_name, delegation) => {
    broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
    const rendered = await openUndelegation(createAccount(delegation));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Retry")).toBeVisible();
    expect(screen.queryByText("Prepare undelegation")).toBeNull();
  });

  it("should not offer to prepare when the user refuses the undelegation on the device", async () => {
    signer.sign.mockRejectedValueOnce(
      Object.assign(new Error("refused"), { name: "UserRefusedOnDevice" }),
    );
    const rendered = await openUndelegation(createAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);

    expect(await screen.findByText("Retry")).toBeVisible();
    expect(screen.queryByText("Prepare undelegation")).toBeNull();
  });

  it("should offer ways to add funds when no UTXO is left to undelegate", async () => {
    const account = createAccount({ dRepHex: ABSTAIN_HEX }, { balance: new BigNumber(5e6) });
    account.cardanoResources.utxos = [];
    await openUndelegation(account);

    expect(await screen.findByText(/insufficient to pay for the network fees/)).toBeVisible();
    expect(screen.getByTestId("disabled-delegation-undelegate-continue")).toBeDisabled();
  });

  it("should show a network error over an earlier lack of funds", async () => {
    const account = createAccount({ dRepHex: ABSTAIN_HEX }, { balance: new BigNumber(5e6) });
    const { cardanoResources } = account;
    const rendered = await openUndelegation({
      ...account,
      cardanoResources: { ...cardanoResources, utxos: [] },
    });
    expect(await screen.findByText(/insufficient to pay for the network fees/)).toBeVisible();
    server.use(
      http.get("*/v1/network/info", () =>
        HttpResponse.json({ error: "backend is down" }, { status: 500 }),
      ),
    );

    await updateStoredAccount(rendered, { cardanoResources });

    expect(await screen.findByText(/backend is down/)).toBeVisible();
    expect(screen.queryByText(/insufficient to pay for the network fees/)).toBeNull();
    expect(screen.queryByText(FUNDS_ERROR)).toBeNull();
  });

  it("should not mention the vote delegation when the feature flag is off", async () => {
    await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));

    expect(await screen.findByTestId("undelegation-message")).toBeVisible();
    expect(screen.queryByText(VOTE_ENDS)).toBeNull();
  });

  it("should notify the stake flow completion after a pool undelegation", async () => {
    const rendered = await openUndelegation(createAccount({ dRepHex: ABSTAIN_HEX }));
    await continueToDevice(rendered, UNDELEGATE_CONTINUE);
    await sign(rendered);
    await screen.findByText("You have successfully undelegated your assets");

    await rendered.user.press(screen.getByText("Close"));

    await waitFor(() => expect(mockNotifyFlowCompleted).toHaveBeenCalledWith("stake"));
  });

  describe("without a pool", () => {
    it("should stop the vote delegation and recover the deposit and the rewards", async () => {
      const rendered = await openFromVoteBlock(
        "Stop vote delegation",
        createAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX }),
      );

      expect(await screen.findByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.getByText(VOTE_ENDS)).toBeVisible();
      expect(screen.getByText(/^2 .*ADA$/)).toBeVisible();
      expect(screen.getByText("Withdrawn rewards")).toBeVisible();
      expect(screen.getByText(/^5 .*ADA$/)).toBeVisible();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);

      expect(await screen.findByText(STOP_SENT)).toBeVisible();
      const { certificates, withdrawals } = signedTransaction();
      expect(certificates).toEqual([
        expect.objectContaining({
          type: expect.stringMatching(/DEREGISTRATION/),
          params: expect.objectContaining({ deposit: "2000000" }),
        }),
      ]);
      expect(withdrawals).toHaveLength(1);

      await updateStoredAccount(rendered, withoutDelegation());
      expect(screen.getByText(STOP_SENT)).toBeVisible();

      await rendered.user.press(screen.getByText("Close"));
      expect(await screen.findByText("Start vote delegation")).toBeVisible();
      expect(screen.queryByText("Recover deposit")).toBeNull();
      expect(mockNotifyFlowCompleted).not.toHaveBeenCalled();
    });

    it("should recover the deposit when a retired DRep ended the vote delegation", async () => {
      const rendered = await openFromVoteBlock(
        "Recover deposit",
        createAccount({
          ...NO_POOL,
          dRepHex: DREP_HEX,
          dRepRetired: true,
          rewards: new BigNumber(0),
        }),
      );

      expect(await screen.findByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.queryByText(VOTE_ENDS)).toBeNull();
      expect(screen.queryByText(VOTE_MAY_END)).toBeNull();
      expect(screen.queryByText("Withdrawn rewards")).toBeNull();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);

      expect(await screen.findByText("Deposit recovery sent")).toBeVisible();
    });

    it("should prepare first, then say that the recovery ends the new vote delegation", async () => {
      const rendered = await openFromVoteBlock("Recover deposit", createAccount(NO_POOL));
      expect(await screen.findByText(PREPARE_RECOVERY_REASON)).toBeVisible();

      await updateStoredAccount(rendered, createAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX }));

      expect(await screen.findByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.getByText(VOTE_ENDS)).toBeVisible();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);
      expect(await screen.findByText("Deposit recovery sent")).toBeVisible();
    });

    it("should keep the recovery when the preparation is retried", async () => {
      broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
      const rendered = await openFromVoteBlock(
        "Stop vote delegation",
        createAccount({ ...NO_POOL, dRepHex: DREP_HEX }),
      );
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);
      await rendered.user.press(await screen.findByText("Prepare deposit recovery"));
      signer.sign.mockRejectedValueOnce(new Error("device failure"));
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);

      await rendered.user.press(await screen.findByText("Retry"));

      expect(await screen.findByText(PREPARE_RECOVERY_REASON)).toBeVisible();
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);
      expect(await screen.findByText("Deposit recovery prepared")).toBeVisible();
      expect(signedTransaction(2).certificates).toEqual([abstainVote]);
    });

    it("should return to a pool review when a pool appears on the device step", async () => {
      const rendered = await openFromVoteBlock(
        "Stop vote delegation",
        createAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX }),
      );
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await screen.findByTestId("sign-on-device");

      await updateStoredAccount(rendered, createAccount({ dRepHex: ABSTAIN_HEX }));

      expect(await screen.findByText(/By un-delegating you will not receive/)).toBeVisible();
      expect(screen.queryByText(DEPOSIT_MESSAGE)).toBeNull();
      expect(screen.queryByTestId("sign-on-device")).toBeNull();
    });

    it("should keep the recovery when a pending operation interrupts the device step", async () => {
      const rendered = await openFromVoteBlock("Recover deposit", createAccount(NO_POOL));
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await screen.findByTestId("sign-on-device");

      await updateStoredAccount(rendered, { pendingOperations: [pendingOperation] });

      expect(await screen.findByText(PREPARE_RECOVERY_REASON)).toBeVisible();
    });

    it("should offer to prepare when the network rejects an unknown vote delegation", async () => {
      broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
      const rendered = await openFromVoteBlock(
        "Stop vote delegation",
        createAccount({ ...NO_POOL, dRepHex: DREP_HEX }),
      );
      expect(await screen.findByText(VOTE_MAY_END)).toBeVisible();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);

      await rendered.user.press(await screen.findByText("Prepare deposit recovery"));
      expect(await screen.findByText(PREPARE_RECOVERY_REASON)).toBeVisible();
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);

      expect(await screen.findByText("Deposit recovery prepared")).toBeVisible();
      expect(signedTransaction(1).certificates).toEqual([abstainVote]);
    });
  });

  describe("claim rewards", () => {
    const PREPARE_CLAIM_REASON = /Cardano lets you claim rewards only when/;
    const UNKNOWN_WARNING = "The network may reject this claim";
    const PREPARE_CLAIM = "Prepare reward claim";
    const SUMMARY = "Cardano-Undelegation-Summary";
    const CLAIM_OFF = "disabled-delegation-undelegate-continue";
    const CLAIM_PROPERTIES = {
      flow: "stake",
      action: "claim_rewards",
      currency: "ADA",
      source: "Account Page",
    };

    const requestSync = jest.fn();
    const ClaimNavigator = () => (
      <BridgeSyncContext.Provider value={requestSync}>
        <TestNavigator screen={VoteAccountScreen} />
      </BridgeSyncContext.Provider>
    );

    const effective = (delegation: Partial<Delegation> = {}) =>
      createAccount({ dRepHex: ABSTAIN_HEX, ...delegation });
    const unknown = () => createAccount({ dRepHex: DREP_HEX });
    const withUtxos = (account: CardanoAccount, amounts: number[]): CardanoAccount => {
      const [utxo] = account.cardanoResources.utxos;
      return {
        ...account,
        cardanoResources: {
          ...account.cardanoResources,
          utxos: amounts.map((amount, index) => ({
            ...utxo,
            hash: `utxo-${index}`,
            amount: new BigNumber(amount),
          })),
        },
      };
    };
    const withDelegation = (
      { cardanoResources }: CardanoAccount,
      over: Partial<Delegation>,
    ): Partial<CardanoAccount> => ({
      cardanoResources: {
        ...cardanoResources,
        delegation: { ...cardanoResources.delegation, ...over } as Delegation,
      },
    });

    const openClaim = async (account: CardanoAccount) => {
      const rendered = render(<ClaimNavigator />, {
        overrideInitialState: (state: State) => ({
          ...state,
          accounts: { ...state.accounts, active: [account] },
        }),
      });
      await rendered.user.press(await screen.findByText("Claim rewards"));
      return rendered;
    };

    const finishSync = (rendered: Rendered, patch: Partial<CardanoAccount> = {}) =>
      updateStoredAccount(rendered, { ...patch, lastSyncDate: new Date(Date.now() + 1000) });

    const expectErrorScreenTracked = (category: string) =>
      expect(jest.mocked(trackPage).mock.calls.map(([page]) => page)).toContainEqual(
        expect.objectContaining({
          category,
          name: "ValidationError",
          props: expect.objectContaining({ ...CLAIM_PROPERTIES, currency: "cardano" }),
        }),
      );

    const getRejected = async (account: CardanoAccount) => {
      broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
      const rendered = await openClaim(account);
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);
      await screen.findByText("Retry");
      return rendered;
    };

    it("should claim the rewards, then track and notify the stake flow", async () => {
      const rendered = await openClaim(effective());

      expect(await screen.findByText(/^5 .*ADA$/)).toBeVisible();
      expect(screen.queryByTestId("undelegation-message")).toBeNull();
      expect(screen.queryByText(/deposit refund/i)).toBeNull();
      expect(screen.queryByText(UNKNOWN_WARNING)).toBeNull();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      expect(track).toHaveBeenCalledWith("SummaryContinue", CLAIM_PROPERTIES);
      await sign(rendered);

      expect(await screen.findByText("Reward claim sent")).toBeVisible();
      const { certificates, withdrawals } = signedTransaction();
      expect(certificates).toEqual([]);
      expect(withdrawals).toEqual([expect.objectContaining({ amount: "5000000" })]);
      expect(
        jest.mocked(track).mock.calls.filter(([event]) => event === "claim_rewards_completed"),
      ).toEqual([["claim_rewards_completed", CLAIM_PROPERTIES]]);
      const getPending = () => accountsSelector(rendered.store.getState())[0].pendingOperations;
      await waitFor(() => expect(getPending()).toHaveLength(1));
      const [claim] = getPending();
      expect(claim).toMatchObject({
        type: "WITHDRAW_UNBONDED",
        hash: "tx-hash",
        extra: { rewards: expect.stringMatching(/^5\s/) },
      });
      expect(claim.fee.gt(0)).toBe(true);
      expect(claim.value).toEqual(claim.fee);
      expect(requestSync).not.toHaveBeenCalled();
      await rendered.user.press(screen.getByText("Close"));
      await waitFor(() => expect(mockNotifyFlowCompleted).toHaveBeenCalledWith("stake"));
    });

    it("should prepare with an Abstain vote first, without ending the stake flow", async () => {
      const rendered = await openClaim(createAccount());

      expect(await screen.findByText(PREPARE_CLAIM_REASON)).toBeVisible();
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);

      expect(await screen.findByText("Reward claim prepared")).toBeVisible();
      expect(signedTransaction().certificates).toEqual([abstainVote]);
      await rendered.user.press(screen.getByText("Close"));
      expect(mockNotifyFlowCompleted).not.toHaveBeenCalled();
      expect(track).not.toHaveBeenCalledWith("claim_rewards_completed", expect.anything());
    });

    it.each([
      ["the claim", effective(), UNDELEGATE_CONTINUE, "CardanoClaimRewards"],
      ["its Abstain vote", createAccount(), PREPARE_CONTINUE, "CardanoPrepareClaimRewards"],
    ])(
      "should track every screen of %s under one category",
      async (_name, account, id, category) => {
        const rendered = await openClaim(account);
        await continueToDevice(rendered, id);
        await sign(rendered);
        await rendered.user.press(await screen.findByText("Close"));

        const pages = jest.mocked(trackPage).mock.calls.map(([page]) => page);
        expect(pages.map(page => page.name)).toEqual([
          "Summary",
          "SelectDevice",
          "ConnectDevice",
          "ValidationSuccess",
        ]);
        pages.forEach(page =>
          expect(page).toMatchObject({
            category,
            props: { ...CLAIM_PROPERTIES, currency: "cardano" },
          }),
        );
      },
    );

    it("should warn that the network may reject a claim with an unknown vote", async () => {
      await openClaim(unknown());

      expect(await screen.findByText(UNKNOWN_WARNING)).toBeVisible();
      await waitFor(() => expect(screen.getByTestId(UNDELEGATE_CONTINUE)).toBeEnabled());
    });

    it("should report a balance that cannot pay the fee without mentioning unstaking", async () => {
      await openClaim(withUtxos(effective(), []));

      expect(await screen.findByText(FUNDS_ERROR)).toBeVisible();
      expect(screen.queryByText(/unstak|insufficient to pay/i)).toBeNull();
      expect(screen.getByTestId(CLAIM_OFF)).toBeDisabled();
    });

    it("should report the same on the summary of the Abstain vote", async () => {
      await openClaim(withUtxos(createAccount(), [1000]));

      expect(await screen.findByText(FUNDS_ERROR)).toBeVisible();
      expect(screen.queryByText(/unstak|insufficient to pay/i)).toBeNull();
      expect(screen.getByTestId(PREPARE_CONTINUE)).toBeDisabled();
    });

    it("should say how much ADA a claim must leave in the account", async () => {
      await openClaim(withUtxos(effective({ rewards: new BigNumber(1e5) }), [5e5]));

      expect(await screen.findByText(/must leave at least \d[\d.]* ADA/)).toBeVisible();
      expect(screen.getByTestId(CLAIM_OFF)).toBeDisabled();
    });

    it("should keep Continue off on a summary with a pending operation", async () => {
      const rendered = await openClaim(effective());
      await waitFor(() => expect(screen.getByTestId(UNDELEGATE_CONTINUE)).toBeEnabled());

      await updateStoredAccount(rendered, { pendingOperations: [pendingOperation] });

      expect(
        await screen.findByText("There is a pending operation for this account"),
      ).toBeVisible();
      expect(screen.getByTestId(CLAIM_OFF)).toBeDisabled();
    });

    it.each<[string, (account: CardanoAccount) => Partial<CardanoAccount>]>([
      ["an operation is pending", () => ({ pendingOperations: [pendingOperation] })],
      ["the rewards change", account => withDelegation(account, { rewards: new BigNumber(7e6) })],
      ["the vote becomes unknown", account => withDelegation(account, { dRepHex: DREP_HEX })],
    ])("should return to the summary from the device step when %s", async (_name, change) => {
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await screen.findByTestId("sign-on-device");

      await updateStoredAccount(rendered, change(account));

      expect(await screen.findByTestId(SUMMARY)).toBeVisible();
      expect(screen.queryByTestId("sign-on-device")).toBeNull();
      expect(signer.sign).not.toHaveBeenCalled();
    });

    it("should return to the Abstain step from the device step when the vote ends", async () => {
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await screen.findByTestId("sign-on-device");

      await updateStoredAccount(rendered, withDelegation(account, { dRepHex: undefined }));

      expect(await screen.findByText(PREPARE_CLAIM_REASON)).toBeVisible();
      expect(signer.sign).not.toHaveBeenCalled();
    });

    it("should stay on the device step when only the UTXOs change", async () => {
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await screen.findByTestId("sign-on-device");

      await finishSync(rendered, withUtxos(account, [1e7, 2e7]));
      await sign(rendered);

      expect(await screen.findByText("Reward claim sent")).toBeVisible();
    });

    it("should sync a rejected claim, then claim the synced rewards on Retry", async () => {
      const account = effective();
      const rendered = await getRejected(account);
      expect(requestSync).toHaveBeenCalledWith(
        expect.objectContaining({ type: "SYNC_ONE_ACCOUNT", priority: 100 }),
      );
      expectErrorScreenTracked("CardanoClaimRewards");

      await finishSync(rendered, withDelegation(account, { rewards: new BigNumber(7e6) }));
      expect(screen.queryByText(PREPARE_CLAIM)).toBeNull();
      await rendered.user.press(screen.getByText("Retry"));

      expect(await screen.findByText(/^7 .*ADA$/)).toBeVisible();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);
      expect(await screen.findByText("Reward claim sent")).toBeVisible();
      expect(signedTransaction(1).withdrawals[0].amount).toBe("7000000");
    });

    it("should offer the Abstain step only after a sync of an unknown vote", async () => {
      const rendered = await getRejected(unknown());
      expect(screen.queryByText(PREPARE_CLAIM)).toBeNull();

      await finishSync(rendered);
      await rendered.user.press(await screen.findByText(PREPARE_CLAIM));

      broadcast.mockRejectedValueOnce(new Error("tx submission failed"));
      requestSync.mockClear();
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);

      // A rejected vote gets the plain Retry: no sync and no second offer.
      expect(await screen.findByText("Retry")).toBeVisible();
      expectErrorScreenTracked("CardanoPrepareClaimRewards");
      expect(screen.queryByText(PREPARE_CLAIM)).toBeNull();
      expect(requestSync).not.toHaveBeenCalled();
      await rendered.user.press(screen.getByText("Retry"));
      await continueToDevice(rendered, PREPARE_CONTINUE);
      await sign(rendered);
      expect(await screen.findByText("Reward claim prepared")).toBeVisible();
    });

    it("should not offer the Abstain step when the sync fails", async () => {
      const rendered = await getRejected(unknown());

      // A failed sync leaves the date of the last one.
      await updateStoredAccount(rendered, { balance: new BigNumber(9e6) });

      expect(screen.queryByText(PREPARE_CLAIM)).toBeNull();
      await rendered.user.press(screen.getByText("Retry"));
      expect(await screen.findByTestId(SUMMARY)).toBeVisible();
    });

    it.each<[string, Partial<Delegation>]>([
      ["the rewards are gone", { rewards: new BigNumber(0) }],
      ["the vote is effective", { dRepHex: ABSTAIN_HEX }],
    ])("should not offer the Abstain step when %s", async (_name, delegation) => {
      const account = unknown();
      const rendered = await getRejected(account);

      await finishSync(rendered, withDelegation(account, delegation));

      expect(screen.queryByText(PREPARE_CLAIM)).toBeNull();
    });

    it("should not sync after a refusal on the device", async () => {
      signer.sign.mockRejectedValueOnce(
        Object.assign(new Error("refused"), { name: "UserRefusedOnDevice" }),
      );
      const rendered = await openClaim(unknown());
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);

      await rendered.user.press(await screen.findByText("Retry"));

      expect(requestSync).not.toHaveBeenCalled();
      await continueToDevice(rendered, UNDELEGATE_CONTINUE);
      await sign(rendered);
      expect(await screen.findByText("Reward claim sent")).toBeVisible();
    });
  });
});
