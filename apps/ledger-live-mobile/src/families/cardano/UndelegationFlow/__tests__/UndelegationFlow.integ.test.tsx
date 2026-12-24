import React from "react";
import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createBridges } from "@ledgerhq/coin-cardano/bridge";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { cardanoTestnetCoinConfig } from "@ledgerhq/coin-cardano/fixtures/config";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import type { CardanoSigner } from "@ledgerhq/coin-cardano/signer";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation } from "@ledgerhq/types-live";
import { act, render, screen, waitFor } from "@tests/test-renderer";
import { server } from "@tests/server";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { NavigatorName } from "~/const";
import { useSelector } from "~/context/hooks";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import { accountsSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";
import CardanoDelegations from "../../Delegations";
import { component as UndelegationFlow } from "../index";

const mockGetAccountBridge = jest.fn();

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
const TestNavigator = () => (
  <QueryClientProvider client={new QueryClient()}>
    <NotificationsPromptProvider>
      <Stack.Navigator>
        <Stack.Screen name="Account" component={AccountScreen} />
        <Stack.Screen
          name={NavigatorName.CardanoUndelegationFlow}
          component={UndelegationFlow}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
    </NotificationsPromptProvider>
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
});
