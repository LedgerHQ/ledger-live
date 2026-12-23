import React, { useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import type { Observable } from "rxjs";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { UpdateYourApp } from "@ledgerhq/ledger-wallet-framework/errors";
import type { Operation } from "@ledgerhq/types-live";
import { track, trackPage } from "@shared/analytics";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  withFlagOverrides,
} from "tests/testSetup";
import { http, HttpResponse, server } from "tests/server";
import FamilyDialogs from "LLD/features/FamilyDialogs";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import OperationsList from "~/renderer/components/OperationsList";
import { accountsSelector } from "~/renderer/reducers/accounts";
import AccountDetailDelegations from "../../AccountDetailDelegations";

const mockSigner = { getAppVersion: jest.fn(), sign: jest.fn() };
const mockExecutorProps = jest.fn();
const mockSignedState = jest.fn();
const mockNavigate = jest.fn();
const mockSync = jest.fn();
let mockDisconnectsAfterSigning = false;

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));
jest.mock("@ledgerhq/live-common/bridge/setup", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/setup"),
  executeWithSigner: () => (_deviceId: string, run: (signer: unknown) => unknown) =>
    run(mockSigner),
}));
jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: ({ accountId }: { accountId: string }) => {
    mockSync(accountId);
    return null;
  },
}));
jest.mock("@ledgerhq/live-common/promise", () => ({
  ...jest.requireActual("@ledgerhq/live-common/promise"),
  execAndWaitAtLeast: (_ms: number, run: () => Promise<unknown>) => run(),
}));
jest.mock("LLD/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: async () => ({}),
  DeviceIntentExecutor: (props: FakeExecutorProps) => (
    <mockConnectedExecutor.Component {...props} />
  ),
}));

type FakeExecutorProps = Readonly<{
  intent: {
    input: unknown;
    onResult: (result: unknown) => void;
    job: (params: object) => Observable<{ type: string }>;
    component: React.ComponentType<Record<string, unknown>>;
  };
  intentComponentExtraProps: object;
  onIntentJobStateChanged: (state: unknown) => void;
  onIntentJobComplete: () => void;
  onExecutorStateChanged: (state: { type: string }) => void;
  onUserCancel: () => void;
}>;

/** Runs the real signing job as if a Nano X were connected with the Cardano app open. */
function ConnectedExecutor(props: FakeExecutorProps) {
  const [jobState, setJobState] = useState<unknown>();
  const [initialProps] = useState(props);
  mockExecutorProps(props);

  useEffect(() => {
    const { intent, onIntentJobComplete, onIntentJobStateChanged, onExecutorStateChanged } =
      initialProps;
    const subscription = intent
      .job({
        input: intent.input,
        onResult: intent.onResult,
        deviceConnectionResult: {
          compatDeviceId: "device",
          connectedDevice: { modelId: "nanoX" },
        },
      })
      .subscribe({
        next: state => {
          setJobState(state);
          if (state.type === "signed") mockSignedState(state);
          onIntentJobStateChanged(state);
        },
        complete: () => {
          if (mockDisconnectsAfterSigning) onExecutorStateChanged({ type: "deviceDisconnected" });
          else onIntentJobComplete();
        },
      });
    return () => subscription.unsubscribe();
  }, [initialProps]);

  const { component: IntentComponent } = props.intent;
  return (
    <IntentComponent
      jobState={jobState}
      extraProps={props.intentComponentExtraProps}
      onClose={props.onUserCancel}
    />
  );
}
const mockConnectedExecutor = { Component: ConnectedExecutor };

const REGISTERED = { status: true, poolId: undefined };
const ABSTAIN_HEX = "2";
const NO_CONFIDENCE_HEX = "3";
const endpoints = { submit: jest.fn() };

function makeAccount(
  delegation?: Partial<CardanoAccount["cardanoResources"]["delegation"]>,
  fields: Partial<CardanoAccount> = {},
): CardanoAccount {
  const account = getCardanoAccountFixture({
    delegation: delegation && getDelegationFixture(delegation),
  });

  return {
    ...account,
    id: `js:2:cardano_testnet:${account.xpub}:cardano`,
    currency: getCryptoCurrencyById("cardano_testnet"),
    balance: new BigNumber(100e6),
    spendableBalance: new BigNumber(100e6),
    cardanoResources: {
      ...account.cardanoResources,
      protocolParams: getProtocolParamsFixture(),
    },
    ...fields,
  };
}

function AccountPage() {
  const { t } = useTranslation();
  const [account] = useSelector(accountsSelector) as CardanoAccount[];
  return (
    <>
      <AccountDetailDelegations account={account} />
      <OperationsList t={t} account={account} title="Last operations" />
      <FamilyDialogs />
    </>
  );
}

const renderAccountPage = (account: CardanoAccount) =>
  render(<AccountPage />, {
    initialState: {
      accounts: [account],
      ...withFlagOverrides({ cardanoVoteDelegation: { enabled: true } }),
    },
  });

type Rendered = ReturnType<typeof renderAccountPage>;

const updateStoredAccount = ({ store }: Rendered, account: CardanoAccount, patch: object) =>
  act(() => {
    store.dispatch(updateAccountWithUpdater(account.id, stored => ({ ...stored, ...patch })));
  });

const startFlow = ({ user }: Rendered) =>
  user.click(screen.getByRole("button", { name: "Start vote delegation" }));

const selectTarget = async ({ user }: Rendered, type: "abstain" | "noConfidence") =>
  user.click(await screen.findByTestId(`cardano-vote-target-${type}`));

const getContinue = () => screen.getByTestId("cardano-vote-review-continue");

const continueToDevice = async ({ user }: Rendered) => {
  await waitFor(() => expect(getContinue()).toBeEnabled());
  await user.click(getContinue());
};

describe("Cardano vote delegation flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDisconnectsAfterSigning = false;
    mockSigner.getAppVersion.mockResolvedValue({ major: 8, minor: 0, patch: 10 });
    mockSigner.sign.mockResolvedValue({ txHashHex: "", witnesses: [] });
    endpoints.submit
      .mockReset()
      .mockImplementation(() => HttpResponse.json({ transaction: { hash: "vote-hash" } }));
    server.use(
      http.get("*/v1/network/info", () =>
        HttpResponse.json({ protocolParams: getProtocolParamsFixture() }),
      ),
      http.post("*/v1/transaction/submit", endpoints.submit),
    );
  });

  it.each([
    { type: "abstain", name: "Always Abstain", dRep: "ABSTAIN", isRegistered: true },
    { type: "abstain", name: "Always Abstain", dRep: "ABSTAIN", isRegistered: false },
    {
      type: "noConfidence",
      name: "Always No Confidence",
      dRep: "NO_CONFIDENCE",
      isRegistered: true,
    },
    {
      type: "noConfidence",
      name: "Always No Confidence",
      dRep: "NO_CONFIDENCE",
      isRegistered: false,
    },
  ] as const)(
    "should delegate the vote to $name when stake key registered is $isRegistered",
    async ({ type, name, dRep, isRegistered }) => {
      const account = makeAccount(isRegistered ? REGISTERED : undefined);
      const rendered = renderAccountPage(account);

      await startFlow(rendered);
      await selectTarget(rendered, type);

      expect(screen.getByTestId("cardano-vote-review-target")).toHaveTextContent(name);
      await waitFor(() => expect(getContinue()).toBeEnabled());
      expect(screen.getByTestId("cardano-vote-review-fee")).toHaveTextContent(/0\.\d+/);
      const deposit = screen.queryByTestId("cardano-vote-review-deposit");
      expect(deposit?.textContent).toEqual(
        isRegistered ? undefined : expect.stringMatching(/2.*It is refunded/),
      );

      await continueToDevice(rendered);

      expect(await screen.findByText("Vote delegation sent")).toBeVisible();
      expect(mockSigner.sign).toHaveBeenCalledTimes(1);
      const { certificates } = mockSigner.sign.mock.calls[0][0].transaction;
      expect(certificates).toHaveLength(isRegistered ? 1 : 2);
      expect(certificates.at(-1)).toMatchObject({
        type: "VOTE_DELEGATION",
        params: { dRep: { type: dRep } },
      });
      expect(endpoints.submit).toHaveBeenCalledTimes(1);
      expect(mockSync).toHaveBeenCalledWith(account.id);
      const [stored] = accountsSelector(rendered.store.getState());
      expect(stored.pendingOperations).toEqual([
        expect.objectContaining({
          type: "DELEGATE_VOTE",
          hash: "vote-hash",
          extra: expect.objectContaining({ voteTarget: { type } }),
        }),
      ]);
    },
  );

  it("should show the new vote delegation and its operation once the account syncs", async () => {
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);
    await screen.findByText("Vote delegation sent");
    const [{ pendingOperations }] = accountsSelector(rendered.store.getState());
    await rendered.user.click(
      within(screen.getByTestId("cardano-vote-success")).getByRole("button", { name: "Close" }),
    );

    updateStoredAccount(rendered, account, {
      pendingOperations: [],
      operations: pendingOperations.map((op: Operation) => ({ ...op, blockHeight: 1 })),
      operationsCount: 1,
      cardanoResources: {
        ...account.cardanoResources,
        delegation: getDelegationFixture({ ...REGISTERED, dRepHex: ABSTAIN_HEX }),
      },
    });

    const block = within(screen.getByTestId("account-detail-cardano-vote-delegation"));
    expect(block.getByText("Always Abstain")).toBeVisible();
    expect(screen.getByTestId(/operation-row/)).toBeVisible();
  });

  it("should mark and disable the current target when the vote delegation is changed", async () => {
    const rendered = renderAccountPage(makeAccount({ ...REGISTERED, dRepHex: NO_CONFIDENCE_HEX }));
    const { user } = rendered;

    await user.click(screen.getByTestId("delegation-row-noConfidence-actions"));
    await user.click(await screen.findByText("Change vote delegation"));

    const current = await screen.findByTestId("cardano-vote-target-noConfidence");
    expect(current).toHaveTextContent("Current");
    await user.click(current);
    expect(screen.queryByTestId("cardano-vote-review-target")).toBeNull();
    expect(screen.getByTestId("cardano-vote-target-abstain")).not.toHaveTextContent("Current");
  });

  it("should sign a vote without a DRep ID when the Cardano app is older than 8.0.10", async () => {
    mockSigner.getAppVersion.mockResolvedValue({ major: 8, minor: 0, patch: 9 });
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);

    expect(await screen.findByText("Vote delegation sent")).toBeVisible();
    expect(mockSigner.sign).toHaveBeenCalledTimes(1);
  });

  it("should ask to update the app and send nothing when signing needs a newer app", async () => {
    mockSigner.sign.mockRejectedValue(
      new UpdateYourApp(undefined, { managerAppName: "Cardano ADA" }),
    );
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);

    expect(await screen.findByText("App update required")).toBeVisible();
    expect(endpoints.submit).not.toHaveBeenCalled();

    await rendered.user.click(screen.getByRole("button", { name: "Open My Ledger" }));

    expect(mockNavigate).toHaveBeenCalledWith("/manager?q=Cardano%20ADA");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should send the same signed transaction again when a failed broadcast is retried", async () => {
    endpoints.submit.mockImplementationOnce(() => HttpResponse.json({}, { status: 400 }));
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);
    await screen.findByTestId("cardano-vote-error");

    await rendered.user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Vote delegation sent")).toBeVisible();
    expect(mockSigner.sign).toHaveBeenCalledTimes(1);
    const bodies = await Promise.all(
      endpoints.submit.mock.calls.map(([{ request }]) => request.json()),
    );
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual(bodies[0]);
  });

  it("should show success when a sync finds the transaction whose broadcast failed", async () => {
    endpoints.submit.mockImplementation(() => HttpResponse.json({}, { status: 400 }));
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);
    await screen.findByTestId("cardano-vote-error");
    const { signedOperation } = mockSignedState.mock.lastCall[0];

    updateStoredAccount(rendered, account, { operations: [signedOperation.operation] });

    expect(await screen.findByText("Vote delegation sent")).toBeVisible();
    expect(track).toHaveBeenCalledWith(
      "vote_delegation_completed",
      expect.objectContaining({ flow: "governance", vote_target: "abstain" }),
    );
  });

  it("should show the error and keep Continue off when the deposit cannot be paid", async () => {
    const account = makeAccount();
    const [utxo] = account.cardanoResources.utxos;
    account.cardanoResources.utxos = [{ ...utxo, amount: new BigNumber(1.5e6) }];
    const rendered = renderAccountPage(account);

    await startFlow(rendered);
    await selectTarget(rendered, "abstain");

    expect(
      await screen.findByText("Ensure that you have 2 ADA available for the deposit"),
    ).toBeVisible();
    expect(screen.queryByText(/Something went wrong/)).toBeNull();
    expect(screen.getByTestId("cardano-vote-review-fee")).toHaveTextContent(/-$/);
    expect(getContinue()).toBeDisabled();
  });

  it("should not sign when the account changes while the review is checked again", async () => {
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await waitFor(() => expect(getContinue()).toBeEnabled());

    fireEvent.click(getContinue());
    updateStoredAccount(rendered, account, {
      pendingOperations: [{ id: "op", hash: "other", type: "OUT", date: new Date() }],
    });

    expect(await screen.findByText("There is a pending operation for this account.")).toBeVisible();
    expect(mockExecutorProps).not.toHaveBeenCalled();
    expect(mockSigner.sign).not.toHaveBeenCalled();
  });

  it("should show why the check failed after Continue and let the user continue again", async () => {
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await waitFor(() => expect(getContinue()).toBeEnabled());
    const bridge = await getAccountBridge(account);
    const failure = Object.assign(new Error("offline"), { name: "NetworkDown" });
    const status = jest.spyOn(bridge, "getTransactionStatus").mockRejectedValueOnce(failure);

    await rendered.user.click(getContinue());

    expect(await screen.findByTestId("cardano-vote-review-error")).toBeVisible();
    expect(mockSigner.sign).not.toHaveBeenCalled();
    status.mockRestore();

    await continueToDevice(rendered);

    expect(await screen.findByText("Vote delegation sent")).toBeVisible();
  });

  it("should broadcast once when the device disconnects right after signing", async () => {
    mockDisconnectsAfterSigning = true;
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);

    expect(await screen.findByText("Vote delegation sent")).toBeVisible();
    expect(endpoints.submit).toHaveBeenCalledTimes(1);
  });

  it("should block signing when a pending operation appears during the review", async () => {
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await waitFor(() => expect(getContinue()).toBeEnabled());

    updateStoredAccount(rendered, account, {
      pendingOperations: [{ id: "op", hash: "other", type: "OUT", date: new Date() }],
    });

    expect(await screen.findByText("There is a pending operation for this account.")).toBeVisible();
    expect(getContinue()).toBeDisabled();
  });

  it("should block signing when a sync shows the target is already the current one", async () => {
    const account = makeAccount(REGISTERED);
    const rendered = renderAccountPage(account);
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await waitFor(() => expect(getContinue()).toBeEnabled());

    updateStoredAccount(rendered, account, {
      cardanoResources: {
        ...account.cardanoResources,
        delegation: getDelegationFixture({ ...REGISTERED, dRepHex: ABSTAIN_HEX }),
      },
    });

    expect(await screen.findByText("This is already your current vote delegation")).toBeVisible();
    expect(getContinue()).toBeDisabled();
  });

  it("should return to the review when the user refuses on the device and closes", async () => {
    mockSigner.sign.mockRejectedValue(
      Object.assign(new Error("refused"), { name: "UserRefusedOnDevice" }),
    );
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);

    await rendered.user.click(await screen.findByTestId("send-signature-cancelled-close"));

    expect(screen.getByTestId("cardano-vote-review-target")).toBeVisible();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Refused",
        props: expect.objectContaining({ flow: "governance" }),
      }),
    );
    expect(endpoints.submit).not.toHaveBeenCalled();
  });

  it("should report every event as governance and the target once it is chosen", async () => {
    const rendered = renderAccountPage(makeAccount(REGISTERED));
    await startFlow(rendered);
    await selectTarget(rendered, "abstain");
    await continueToDevice(rendered);
    await screen.findByText("Vote delegation sent");

    const flows = jest.mocked(track).mock.calls.map(([, properties]) => properties);
    expect(flows.length).toBeGreaterThan(0);
    flows.forEach(properties => expect(properties).toMatchObject({ flow: "governance" }));
    expect(track).toHaveBeenCalledWith(
      "button_clicked2",
      expect.objectContaining({ button: "Select target", vote_target: "abstain" }),
    );
    const screens = jest.mocked(trackPage).mock.calls.map(([page]) => page);
    expect(screens.map(({ category, name }) => `${category} ${name}`)).toEqual([
      "Vote delegation Target",
      "Vote delegation Review",
      "Vote delegation Success",
    ]);
    const [targetScreen, ...laterScreens] = screens.map(({ props }) => props);
    expect(targetScreen).toMatchObject({ flow: "governance" });
    expect(targetScreen).not.toHaveProperty("vote_target");
    laterScreens.forEach(props =>
      expect(props).toMatchObject({ flow: "governance", vote_target: "abstain" }),
    );
    expect(mockExecutorProps.mock.lastCall[0]).toMatchObject({
      sourceFlow: "governance",
      analyticsProperties: { flow: "governance", vote_target: "abstain" },
    });
  });
});
