import React from "react";
import { BackHandler } from "react-native";
import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBridges } from "@ledgerhq/coin-cardano/bridge";
import { cardanoTestnetCoinConfig } from "@ledgerhq/coin-cardano/fixtures/config";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import type { CardanoSigner } from "@ledgerhq/coin-cardano/signer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { UpdateYourApp } from "@ledgerhq/ledger-wallet-framework/errors";
import type { Operation } from "@ledgerhq/types-live";
import { track, trackPage } from "@shared/analytics";
import { act, render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
import { server } from "@tests/server";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { NavigatorName } from "~/const";
import { useSelector } from "~/context/hooks";
import { accountsSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";
import AccountDetailDelegations from "../../AccountDetailDelegations";
import { component as VoteDelegationFlow } from "../index";

const mockGetAccountBridge = jest.fn();

jest.mock("@ledgerhq/live-common/bridge/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/index"),
  getAccountBridge: () => mockGetAccountBridge(),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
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
  renderOnResult: (result: unknown) => React.ReactNode;
  onSelectDeviceLink: () => void;
};

// Stands for the connected device: signs through the real Cardano bridge.
jest.mock("~/components/DeviceAction", () => {
  const { useState } = jest.requireActual("react");
  const { Pressable, Text } = jest.requireActual("react-native");
  const DeviceAction = ({
    request,
    device,
    renderOnResult,
    onSelectDeviceLink,
  }: DeviceActionProps) => {
    const [result, setResult] = useState(null);
    const sign = async () => {
      const bridge = await mockGetAccountBridge();
      bridge
        .signOperation({
          account: request.account,
          transaction: request.transaction,
          deviceId: device.deviceId,
        })
        .subscribe({
          next: (event: { type: string; signedOperation?: unknown }) => {
            if (event.type === "signed") setResult({ signedOperation: event.signedOperation });
          },
          error: (transactionSignError: Error) => setResult({ transactionSignError }),
        });
    };
    return result ? (
      renderOnResult(result)
    ) : (
      <>
        <Pressable testID="sign-on-device" onPress={sign}>
          <Text>Sign</Text>
        </Pressable>
        <Pressable testID="use-another-device" onPress={onSelectDeviceLink}>
          <Text>Use another device</Text>
        </Pressable>
      </>
    );
  };
  return { __esModule: true, default: DeviceAction };
});

const FEE = /^0\.\d+ .*ADA$/;

const signer = {
  getAddress: jest.fn(),
  getPublicKey: jest.fn(),
  getAppVersion: jest.fn(),
  sign: jest.fn(),
};
const broadcast = jest.fn();
const dRepList = jest.fn();

const ARMY = {
  dRepId: "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx",
  hex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab",
  name: "Army of Spies",
};
const UNNAMED = {
  dRepId: "drep1y2fuq57as394eh7674mux3gpc6u8vqh8a7yfyd5p0npmnwg4aj6j8",
  hex: "2293c053dd844b5cdfdaf577c34501c6b87602e7ef889236817cc3b9b9",
};
const DREP_ROWS = {
  army: {
    hex: ARMY.hex,
    active: "2026-12-20T12:00:00.000Z",
    registered: "2026-08-11T12:33:00.000Z",
    retired: null,
    meta: { givenName: ARMY.name },
  },
  unnamed: {
    hex: UNNAMED.hex,
    active: null,
    registered: "2026-08-11T12:33:00.000Z",
    retired: null,
    meta: null,
  },
};

/** Two pages without a search; with one, the DRep whose name contains it or whose ID it is. */
const answerDRepList = ({ request }: { request: Request }) => {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.toLowerCase();
  if (search) {
    const isFound = ARMY.name.toLowerCase().includes(search) || search === ARMY.dRepId;
    const dRepList = isFound ? [DREP_ROWS.army] : [];
    return HttpResponse.json({ count: dRepList.length, dRepList });
  }
  const dRepList = [searchParams.get("pageNo") === "1" ? DREP_ROWS.army : DREP_ROWS.unnamed];
  return HttpResponse.json({ count: 51, dRepList });
};

const backHandlerSpy = jest.spyOn(BackHandler, "addEventListener");

const Stack = createNativeStackNavigator();

const AccountScreen = () => {
  const [account] = useSelector(accountsSelector);
  return <AccountDetailDelegations account={account} />;
};

const TestNavigator = () => (
  <Stack.Navigator>
    <Stack.Screen name="Account" component={AccountScreen} />
    <Stack.Screen
      name={NavigatorName.CardanoVoteDelegationFlow}
      component={VoteDelegationFlow}
      options={{ headerShown: false }}
    />
  </Stack.Navigator>
);

const createAccount = (
  delegation: CardanoAccount["cardanoResources"]["delegation"],
): CardanoAccount => {
  const account = getCardanoAccountFixture({ delegation });
  return {
    ...account,
    currency: getCryptoCurrencyById("cardano_testnet"),
    cardanoResources: { ...account.cardanoResources, protocolParams: getProtocolParamsFixture() },
  };
};

const registered = () => createAccount(getDelegationFixture());
const unregistered = () => createAccount(undefined);

const renderFlow = (account: CardanoAccount) =>
  render(<TestNavigator />, {
    overrideInitialState: (state: State) => ({
      ...withFlagOverrides({ cardanoVoteDelegation: { enabled: true } })(state),
      accounts: { ...state.accounts, active: [account] },
    }),
  });

type User = ReturnType<typeof renderFlow>["user"];

const reachReview = async (user: User, target = "abstain") => {
  await user.press(screen.getByText("Start vote delegation"));
  await user.press(await screen.findByTestId(`cardano-vote-target-${target}`));
  expect(await screen.findByTestId("cardano-vote-review-target")).toBeVisible();
};

const openDRepList = async (user: User) => {
  await user.press(screen.getByText(/^(Start|Change) vote delegation$/));
  await user.press(await screen.findByTestId("cardano-vote-target-drep"));
};

const findDRep = ({ dRepId }: { dRepId: string }) => screen.findByTestId(`cardano-drep-${dRepId}`);

const loadNextPage = async () => {
  await findDRep(ARMY);
  await act(async () => {
    screen.getByTestId("cardano-drep-list").props.onEndReached?.({ distanceFromEnd: 0 });
  });
};

const selectDRep = async (user: User, dRep: { dRepId: string }) => {
  await user.press(await findDRep(dRep));
  expect(await screen.findByTestId("cardano-vote-review-drep-id")).toHaveTextContent(dRep.dRepId);
};

const continueToDevice = async (user: User) => {
  await waitFor(() => expect(screen.getByTestId("cardano-vote-review-continue")).toBeEnabled());
  await user.press(screen.getByTestId("cardano-vote-review-continue"));
  await user.press(await screen.findByTestId("select-device"));
};

/** The app shows a broadcast for at least 3 seconds. */
const findSuccess = () => screen.findByText("Vote delegation sent", {}, { timeout: 8000 });

const sign = async (user: User) => user.press(await screen.findByTestId("sign-on-device"));

/** Runs the last registered handler first, as the system does, until one handles the press. */
const pressSystemBack = () => {
  const removed = new Set(
    backHandlerSpy.mock.results.flatMap(({ value }, index) =>
      value.remove.mock.calls.length > 0 ? [index] : [],
    ),
  );
  return backHandlerSpy.mock.calls
    .filter((_call, index) => !removed.has(index))
    .reverse()
    .some(([, handler]) => handler({} as Parameters<typeof handler>[0]));
};

const signedCertificates = () => {
  expect(signer.sign).toHaveBeenCalledTimes(1);
  return signer.sign.mock.calls[0][0].transaction.certificates;
};

const voteCertificate = (type: string) =>
  expect.objectContaining({
    type: "VOTE_DELEGATION",
    params: expect.objectContaining({ dRep: { type } }),
  });

const updateStoredAccount = (
  store: ReturnType<typeof renderFlow>["store"],
  update: Partial<CardanoAccount>,
) =>
  act(async () => {
    store.dispatch(
      updateAccountWithUpdater({
        accountId: accountsSelector(store.getState())[0].id,
        updater: account => ({ ...account, ...update }),
      }),
    );
  });

describe("Cardano vote delegation flow", () => {
  jest.setTimeout(30_000);

  beforeEach(() => {
    jest.clearAllMocks();
    backHandlerSpy.mockImplementation(() => ({ remove: jest.fn() }));
    signer.getAppVersion.mockResolvedValue({ major: 8, minor: 0, patch: 10 });
    signer.sign.mockResolvedValue({ txHashHex: "", witnesses: [] });
    broadcast.mockImplementation(({ signedOperation }) =>
      Promise.resolve({ ...signedOperation.operation, hash: "vote-hash" }),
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
    const resolved = Object.assign(Promise.resolve(bridge), { status: "fulfilled", value: bridge });
    mockGetAccountBridge.mockReturnValue(resolved);
    dRepList.mockReset().mockImplementation(answerDRepList);
    server.use(
      http.get("*/v1/drep/list", dRepList),
      http.get("*/v1/network/info", () =>
        HttpResponse.json({ protocolParams: getProtocolParamsFixture() }),
      ),
    );
  });

  it.each([
    ["Always Abstain", "abstain", "ABSTAIN", "2"],
    ["Always No Confidence", "noConfidence", "NO_CONFIDENCE", "3"],
  ])(
    "should sign a vote for %s alone when the stake key is registered",
    async (name, type, dRepType, dRepHex) => {
      const { user, store } = renderFlow(registered());

      await reachReview(user, type);
      expect(screen.getByText(name)).toBeVisible();
      expect(await screen.findByText(FEE)).toBeVisible();
      expect(screen.queryByText("Refundable deposit")).toBeNull();
      await continueToDevice(user);
      await sign(user);

      expect(await findSuccess()).toBeVisible();
      expect(signedCertificates()).toEqual([voteCertificate(dRepType)]);
      expect(broadcast).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(accountsSelector(store.getState())[0].pendingOperations).toEqual([
          expect.objectContaining({
            type: "DELEGATE_VOTE",
            extra: expect.objectContaining({ voteTarget: { type } }),
          }),
        ]),
      );

      await user.press(screen.getByText("Close"));
      expect(await screen.findByText("Start vote delegation")).toBeVisible();
      await updateStoredAccount(store, createAccount(getDelegationFixture({ dRepHex })));
      expect(await screen.findByText(name)).toBeVisible();
      expect(screen.getByText("Change vote delegation")).toBeVisible();
    },
  );

  it.each([
    ["Always Abstain", "abstain", "ABSTAIN"],
    ["Always No Confidence", "noConfidence", "NO_CONFIDENCE"],
  ])(
    "should show the deposit and register the stake key with a vote for %s when it is not registered",
    async (name, type, dRepType) => {
      const { user } = renderFlow(unregistered());

      await reachReview(user, type);
      expect(screen.getByText(name)).toBeVisible();
      expect(await screen.findByText(FEE)).toBeVisible();
      expect(screen.getByText("Refundable deposit")).toBeVisible();
      expect(screen.getByText(/^2 .*ADA$/)).toBeVisible();
      await continueToDevice(user);
      await sign(user);

      expect(await findSuccess()).toBeVisible();
      expect(signedCertificates()).toEqual([
        expect.objectContaining({ type: "REGISTRATION" }),
        voteCertificate(dRepType),
      ]);
      expect(broadcast).toHaveBeenCalledTimes(1);
    },
  );

  it("should mark the current target and refuse it", async () => {
    const { user } = renderFlow(createAccount(getDelegationFixture({ dRepHex: "2" })));

    await user.press(screen.getByText("Change vote delegation"));

    expect(await screen.findByText("Current")).toBeVisible();
    expect(screen.getByTestId("cardano-vote-target-abstain")).toBeDisabled();
    expect(screen.getByTestId("cardano-vote-target-noConfidence")).toBeEnabled();
  });

  it("should show the missing deposit before signing", async () => {
    const account = unregistered();
    account.cardanoResources.utxos[0].amount = new BigNumber(1.5e6);
    const { user } = renderFlow(account);

    await reachReview(user);

    expect(
      await screen.findByText("Ensure that you have 2 ADA available for the deposit"),
    ).toBeVisible();
    expect(screen.getByTestId("cardano-vote-review-continue")).toBeDisabled();
  });

  it("should wait for a pending operation before signing", async () => {
    const account = { ...registered(), pendingOperations: [{ id: "op" } as Operation] };
    const { user } = renderFlow(account);

    await reachReview(user);

    expect(await screen.findByText("There is a pending operation for this account")).toBeVisible();
    expect(screen.getByTestId("cardano-vote-review-continue")).toBeDisabled();
  });

  it("should sign a vote without a DRep ID when the Cardano app is older than 8.0.10", async () => {
    signer.getAppVersion.mockResolvedValue({ major: 8, minor: 0, patch: 9 });
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await sign(user);

    expect(await findSuccess()).toBeVisible();
    expect(signer.sign).toHaveBeenCalledTimes(1);
  });

  it("should ask for an update and send nothing when signing needs a newer app", async () => {
    signer.sign.mockRejectedValueOnce(
      new UpdateYourApp(undefined, { managerAppName: "Cardano ADA" }),
    );
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await sign(user);

    expect(await screen.findByText("App update needed")).toBeVisible();
    expect(screen.getByText("Open My Ledger")).toBeVisible();
    expect(broadcast).not.toHaveBeenCalled();
  });

  it("should go back to the review on retry and succeed", async () => {
    signer.sign.mockRejectedValueOnce(new Error("device failure"));
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await sign(user);
    await user.press(await screen.findByText("Retry"));

    expect(await screen.findByTestId("cardano-vote-review-target")).toBeVisible();
    await continueToDevice(user);
    await sign(user);

    expect(await findSuccess()).toBeVisible();
  });

  it.each([
    ["the stake key was registered", unregistered(), registered()],
    ["an operation is pending", registered(), { pendingOperations: [{ id: "op" } as Operation] }],
    [
      "the target became the current one",
      registered(),
      createAccount(getDelegationFixture({ dRepHex: "2" })),
    ],
  ])("should go back to the review when %s meanwhile", async (_name, account, update) => {
    const { user, store } = renderFlow(account);

    await reachReview(user);
    await waitFor(() => expect(screen.getByTestId("cardano-vote-review-continue")).toBeEnabled());
    await user.press(screen.getByTestId("cardano-vote-review-continue"));
    await screen.findByTestId("select-device");
    await updateStoredAccount(store, update);
    await user.press(screen.getByTestId("select-device"));

    expect(
      await screen.findByText("Your account has changed. Check the details again."),
    ).toBeVisible();
    expect(screen.queryByTestId("sign-on-device")).toBeNull();
  });

  it("should validate again with fresh protocol parameters on retry", async () => {
    signer.sign.mockRejectedValueOnce(new Error("device failure"));
    const { user } = renderFlow(unregistered());

    await reachReview(user);
    expect(await screen.findByText(/^2 .*ADA$/)).toBeVisible();
    await continueToDevice(user);
    await sign(user);
    server.use(
      http.get("*/v1/network/info", () =>
        HttpResponse.json({
          protocolParams: { ...getProtocolParamsFixture(), stakeKeyDeposit: "3000000" },
        }),
      ),
    );
    await user.press(await screen.findByText("Retry"));

    expect(await screen.findByText(/^3 .*ADA$/)).toBeVisible();
  });

  it("should stop the signing attempt when another device is being selected", async () => {
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await user.press(await screen.findByTestId("use-another-device"));

    expect(await screen.findByTestId("select-device")).toBeVisible();
    expect(screen.queryByTestId("sign-on-device", { includeHiddenElements: true })).toBeNull();
  });

  it("should check the account again when coming back from the selection of another device", async () => {
    const { user, store } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await user.press(await screen.findByTestId("use-another-device"));
    await screen.findByTestId("select-device");
    await updateStoredAccount(store, { pendingOperations: [{ id: "op" } as Operation] });
    await act(async () => {
      pressSystemBack();
    });

    expect(
      await screen.findByText("Your account has changed. Check the details again."),
    ).toBeVisible();
    expect(screen.queryByTestId("sign-on-device")).toBeNull();
  });

  it("should ignore the system back button while the vote is broadcast", async () => {
    let completeBroadcast = () => {};
    broadcast.mockImplementation(
      ({ signedOperation }) =>
        new Promise(resolve => {
          completeBroadcast = () => resolve({ ...signedOperation.operation, hash: "vote-hash" });
        }),
    );
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await sign(user);
    await waitFor(() => expect(broadcast).toHaveBeenCalledTimes(1));
    await act(async () => {
      pressSystemBack();
    });

    expect(screen.queryByTestId("select-device")).toBeNull();
    completeBroadcast();
    expect(await findSuccess()).toBeVisible();
  });

  it("should block signing when the target became the current one meanwhile", async () => {
    const { user, store } = renderFlow(registered());

    await reachReview(user);
    await updateStoredAccount(store, createAccount(getDelegationFixture({ dRepHex: "2" })));

    expect(await screen.findByText("This is already your current vote delegation")).toBeVisible();
    expect(screen.getByTestId("cardano-vote-review-continue")).toBeDisabled();
  });

  it("should report every step as governance", async () => {
    const { user } = renderFlow(registered());

    await reachReview(user);
    await continueToDevice(user);
    await sign(user);
    await findSuccess();
    await user.press(screen.getByText("Close"));

    const pages = jest
      .mocked(trackPage)
      .mock.calls.map(([page]) => page)
      .filter(({ category }) => category === "CardanoVoteDelegation");
    expect(pages.map(({ name }) => name)).toEqual([
      "Target",
      "Review",
      "SelectDevice",
      "ConnectDevice",
      "ValidationSuccess",
    ]);
    pages.forEach(({ props }) => expect(props).toMatchObject({ flow: "governance" }));
    expect(track).toHaveBeenCalledWith(
      "SendSuccessClose",
      expect.objectContaining({ flow: "governance" }),
    );
  });

  it.each([
    ["Retry", "SendErrorRetry", "cardano-vote-review-target"],
    ["Close", "SendErrorClose", "account-detail-cardano-vote-delegation"],
  ])(
    "should report the error screen and its %s as governance",
    async (label, event, nextTestID) => {
      signer.sign.mockRejectedValueOnce(new Error("device failure"));
      const { user } = renderFlow(registered());

      await reachReview(user);
      await continueToDevice(user);
      await sign(user);
      await user.press(await screen.findByText(label));

      expect(await screen.findByTestId(nextTestID)).toBeVisible();
      expect(trackPage).toHaveBeenCalledWith(
        {
          category: "CardanoVoteDelegation",
          name: "ValidationError",
          props: expect.objectContaining({ flow: "governance" }),
        },
        expect.anything(),
      );
      expect(track).toHaveBeenCalledWith(event, expect.objectContaining({ flow: "governance" }));
    },
  );

  it.each([
    ["name", "spies"],
    ["ID", ARMY.dRepId],
  ])("should sign a vote for the DRep found by %s", async (_kind, search) => {
    const { user, store } = renderFlow(registered());
    await openDRepList(user);
    await user.type(await screen.findByTestId("cardano-drep-search"), search);
    await waitFor(() => expect(dRepList).toHaveBeenCalledTimes(2));
    const { request } = dRepList.mock.calls[1][0];
    expect(new URL(request.url).searchParams.get("search")).toBe(search);

    expect(await findDRep(ARMY)).toBeVisible();
    expect(screen.getByText(ARMY.name)).toBeVisible();
    expect(screen.getByText(ARMY.dRepId)).toBeVisible();
    expect(screen.getByText(/^Last active .*2026/)).toBeVisible();
    await selectDRep(user, ARMY);
    expect(screen.getByTestId("cardano-vote-review-target")).toHaveTextContent(
      new RegExp(ARMY.name),
    );
    await continueToDevice(user);
    await sign(user);

    expect(await findSuccess()).toBeVisible();
    expect(signedCertificates()).toEqual([
      expect.objectContaining({
        type: "VOTE_DELEGATION",
        params: expect.objectContaining({
          dRep: expect.objectContaining({ keyHashHex: ARMY.hex.slice(2) }),
        }),
      }),
    ]);
    await waitFor(() =>
      expect(accountsSelector(store.getState())[0].pendingOperations[0].extra).toMatchObject({
        voteTarget: { type: "drep", dRepId: ARMY.dRepId },
      }),
    );
    const events = JSON.stringify([
      jest.mocked(track).mock.calls,
      jest.mocked(trackPage).mock.calls,
    ]);
    expect(events).not.toMatch(new RegExp(`spies|${ARMY.dRepId}`, "i"));
  });

  it("should load the next DReps at the end of the list", async () => {
    const { user } = renderFlow(registered());
    await openDRepList(user);
    await loadNextPage();

    expect(await findDRep(UNNAMED)).toBeVisible();
    expect(screen.getByText("Unnamed DRep")).toBeVisible();
    expect(screen.getByText("Last activity unavailable")).toBeVisible();
    expect(screen.getByText(ARMY.name)).toBeVisible();
  });

  it("should mark the current DRep and accept a change to another one", async () => {
    const { user } = renderFlow(createAccount(getDelegationFixture({ dRepHex: ARMY.hex })));
    await openDRepList(user);
    await loadNextPage();

    expect(await findDRep(ARMY)).toBeDisabled();
    expect(screen.getByText("Current")).toBeVisible();
    await selectDRep(user, UNNAMED);
    await continueToDevice(user);

    expect(await screen.findByTestId("sign-on-device")).toBeVisible();
  });

  it("should tell when no DRep matches the search", async () => {
    const { user } = renderFlow(registered());
    await openDRepList(user);
    await user.type(await screen.findByTestId("cardano-drep-search"), "nobody");

    expect(await screen.findByText("No DRep found")).toBeVisible();
  });

  it("should show an error, not an empty list, and load the list on retry", async () => {
    dRepList.mockImplementationOnce(() => HttpResponse.json({}, { status: 400 }));
    const { user } = renderFlow(registered());
    await openDRepList(user);

    expect(await screen.findByText("The DRep list could not be loaded")).toBeVisible();
    expect(screen.queryByText("No DRep found")).toBeNull();
    await user.press(screen.getByText("Retry"));

    expect(await findDRep(ARMY)).toBeVisible();
    expect(screen.queryByTestId("cardano-drep-error")).toBeNull();
  });

  it("should not sign a vote for a DRep when the Cardano app is older than 8.0.10", async () => {
    signer.getAppVersion.mockResolvedValue({ major: 8, minor: 0, patch: 9 });
    const { user } = renderFlow(registered());
    await openDRepList(user);
    await selectDRep(user, ARMY);
    await continueToDevice(user);
    await sign(user);

    expect(await screen.findByText("App update needed")).toBeVisible();
    expect(signer.sign).not.toHaveBeenCalled();
  });

  it("should keep the DRep name in the review after a signing error", async () => {
    signer.sign.mockRejectedValueOnce(new Error("device failure"));
    const { user } = renderFlow(registered());
    await openDRepList(user);
    await selectDRep(user, ARMY);
    await continueToDevice(user);
    await sign(user);
    await user.press(await screen.findByText("Retry"));

    expect(await screen.findByTestId("cardano-vote-review-target")).toHaveTextContent(
      new RegExp(ARMY.name),
    );
  });

  it("should keep the DRep name in the review when the account changed meanwhile", async () => {
    const { user, store } = renderFlow(registered());
    await openDRepList(user);
    await selectDRep(user, ARMY);
    await waitFor(() => expect(screen.getByTestId("cardano-vote-review-continue")).toBeEnabled());
    await user.press(screen.getByTestId("cardano-vote-review-continue"));
    await screen.findByTestId("select-device");
    await updateStoredAccount(store, { pendingOperations: [{ id: "op" } as Operation] });
    await user.press(screen.getByTestId("select-device"));

    expect(
      await screen.findByText("Your account has changed. Check the details again."),
    ).toBeVisible();
    expect(screen.getByTestId("cardano-vote-review-target")).toHaveTextContent(
      new RegExp(ARMY.name),
    );
  });
});
