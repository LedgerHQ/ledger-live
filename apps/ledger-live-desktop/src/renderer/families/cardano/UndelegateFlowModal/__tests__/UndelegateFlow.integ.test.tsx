import React, { useEffect, useState } from "react";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getCardanoAccountFixture } from "@ledgerhq/coin-cardano/fixtures/accounts";
import { getDelegationFixture } from "@ledgerhq/coin-cardano/fixtures/delegation";
import { getProtocolParamsFixture } from "@ledgerhq/coin-cardano/fixtures/protocolParams";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { track, trackPage } from "@shared/analytics";
import type { CardanoAccount, Transaction } from "@ledgerhq/live-common/families/cardano/types";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { useSelector } from "LLD/hooks/redux";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { http, HttpResponse, server } from "tests/server";
import { updateAccountWithUpdater } from "~/renderer/actions/accounts";
import { accountsSelector } from "~/renderer/reducers/accounts";
import AccountDetailDelegations from "../../AccountDetailDelegations";
import ContextMenu from "../../Delegation/ContextMenu";
import UndelegateFlowModal from "../index";

const mockSigner = { getAppVersion: jest.fn(), sign: jest.fn() };
const mockSyncOnMount = jest.fn();

jest.mock("@ledgerhq/live-common/bridge/setup", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/setup"),
  executeWithSigner: () => (_deviceId: string, run: (signer: unknown) => unknown) =>
    run(mockSigner),
}));
jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: (props: { accountId: string; priority: number }) => {
    mockSyncOnMount(props);
    return null;
  },
  SyncSkipUnderPriority: () => <div data-testid="sync-paused" />,
}));
jest.mock("@ledgerhq/live-common/promise", () => ({
  ...jest.requireActual("@ledgerhq/live-common/promise"),
  execAndWaitAtLeast: (_ms: number, run: () => Promise<unknown>) => run(),
}));
jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: (props: DeviceActionProps) => <mockConnectedDevice.Component {...props} />,
}));

type DeviceActionProps = Readonly<{
  request: { account: CardanoAccount; transaction: Transaction };
  onResult: (
    result: { signedOperation: SignedOperation } | { transactionSignError: Error },
  ) => void;
}>;

/** Runs the real signing as if a device were connected with the Cardano app open. */
function ConnectedDevice({ request, onResult }: DeviceActionProps) {
  const { account, transaction } = request;
  useEffect(() => {
    let isCancelled = false;
    let subscription: { unsubscribe: () => void } | undefined;
    getAccountBridge(account).then(bridge => {
      if (isCancelled) return;
      subscription = bridge.signOperation({ account, transaction, deviceId: "device" }).subscribe({
        next: event => {
          if (event.type === "signed") onResult({ signedOperation: event.signedOperation });
        },
        error: error => onResult({ transactionSignError: error }),
      });
    });
    return () => {
      isCancelled = true;
      subscription?.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div data-testid="device-action" />;
}
const mockConnectedDevice = { Component: ConnectedDevice };

const ABSTAIN_HEX = "2";
const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
const endpoints = { submit: jest.fn(), networkInfo: jest.fn() };

type Delegation = NonNullable<CardanoAccount["cardanoResources"]["delegation"]>;

const delegationWith = (over: Partial<Delegation> = {}) =>
  getDelegationFixture({ rewards: new BigNumber(5e6), ...over });

function makeAccount(
  delegation: Partial<Delegation> = {},
  fields: Partial<CardanoAccount> = {},
): CardanoAccount {
  const account = getCardanoAccountFixture({ delegation: delegationWith(delegation) });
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

const operation = (fields: object) =>
  ({
    id: "op",
    hash: "other",
    type: "OUT",
    date: new Date(),
    extra: {},
    ...fields,
  }) as unknown as Operation;

function AccountPage() {
  const [account] = useSelector(accountsSelector) as CardanoAccount[];
  return (
    <>
      <ContextMenu account={account} />
      <UndelegateFlowModal />
    </>
  );
}

async function openUndelegation(account: CardanoAccount) {
  const rendered = render(<AccountPage />, { initialState: { accounts: [account] } });
  await rendered.user.click(screen.getByTestId("delegation-context-menu-button"));
  await rendered.user.click(await screen.findByTestId("delegation-undelegate-button"));
  await screen.findByTestId("modal-cardano-undelegate");
  return rendered;
}

function VoteAccountPage() {
  const [account] = useSelector(accountsSelector) as CardanoAccount[];
  return (
    <>
      <AccountDetailDelegations account={account} />
      <UndelegateFlowModal />
    </>
  );
}

const renderVoteAccount = (account: CardanoAccount) =>
  render(<VoteAccountPage />, {
    initialState: {
      accounts: [account],
      ...withFlagOverrides({ cardanoVoteDelegation: { enabled: true } }),
    },
  });

async function recoverDeposit(account: CardanoAccount) {
  const rendered = renderVoteAccount(account);
  await rendered.user.click(screen.getByRole("button", { name: "Recover deposit" }));
  await screen.findByTestId("modal-cardano-undelegate");
  return rendered;
}

async function stopVoteDelegation(account: CardanoAccount) {
  const rendered = renderVoteAccount(account);
  await rendered.user.click(screen.getByRole("button", { name: "Manage" }));
  await rendered.user.click(await screen.findByRole("menuitem", { name: "Stop vote delegation" }));
  await screen.findByTestId("modal-cardano-undelegate");
  return rendered;
}
type Rendered = Awaited<ReturnType<typeof openUndelegation>>;

const updateStoredAccount = ({ store }: Rendered, { id }: CardanoAccount, patch: object) =>
  act(async () => {
    store.dispatch(updateAccountWithUpdater(id, stored => ({ ...stored, ...patch })));
  });

const withDelegation = (account: CardanoAccount, delegation: Partial<Delegation>) => ({
  cardanoResources: { ...account.cardanoResources, delegation: delegationWith(delegation) },
});

const getContinue = () => screen.getByTestId("undelegate-continue-button");

const continueToDevice = async ({ user }: Rendered) => {
  await waitFor(() => expect(getContinue()).toBeEnabled());
  await user.click(getContinue());
};

const signedCertificates = (call = 0) =>
  mockSigner.sign.mock.calls[call][0].transaction.certificates;

async function openClaim(account: CardanoAccount) {
  const rendered = renderVoteAccount(account);
  await rendered.user.click(screen.getByRole("button", { name: "Claim rewards" }));
  await screen.findByTestId("modal-cardano-undelegate");
  return rendered;
}

const finishSync = (rendered: Rendered, account: CardanoAccount, patch: object = {}) =>
  updateStoredAccount(rendered, account, {
    ...patch,
    lastSyncDate: new Date(Date.now() + 1000),
  });

async function claimAndGetRejected(rendered: Rendered) {
  endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
  await continueToDevice(rendered);
  await screen.findByRole("button", { name: "Retry" });
}

const getRetry = () => screen.getByRole("button", { name: "Retry" });
const queryPrepareClaim = () => screen.queryByRole("button", { name: "Prepare reward claim" });

const rejectedByNetwork = () =>
  HttpResponse.json({ error: "tx submission failed" }, { status: 400 });

const FUNDS_ERROR = "Please ensure you have enough funds to pay for fees";
const STOP_SENT = /any vote delegation ends and your deposit returns/;
const NO_POOL = { poolId: undefined };
const DEPOSIT_MESSAGE = /This deregisters your stake key and returns the deposit/;
const VOTE_ENDS = "This also ends your vote delegation.";
const VOTE_MAY_END = /If your vote delegation is still in effect/;
const PREPARE_RECOVERY_REASON = /Recovering your deposit withdraws your staking rewards/;
const PREPARE_REASON = /Undelegating withdraws your staking rewards/;
const UNDELEGATE_MESSAGE = /By un-delegating you will not receive any rewards/;
const getRewardsRow = () => screen.getByTestId("undelegate-withdrawn-rewards");
const getFeeRow = () => screen.getByTestId("undelegate-fees-label").parentElement;

describe("Cardano undelegation flow", () => {
  const modalsRoot = document.createElement("div");
  modalsRoot.id = "modals";

  beforeEach(() => {
    jest.clearAllMocks();
    document.body.appendChild(modalsRoot);
    mockSigner.getAppVersion.mockResolvedValue({ major: 7, minor: 1, patch: 4 });
    mockSigner.sign.mockResolvedValue({ txHashHex: "", witnesses: [] });
    endpoints.submit
      .mockReset()
      .mockImplementation(() => HttpResponse.json({ transaction: { hash: "tx-hash" } }));
    endpoints.networkInfo
      .mockReset()
      .mockImplementation(() => HttpResponse.json({ protocolParams: getProtocolParamsFixture() }));
    server.use(
      http.get("*/v1/network/info", endpoints.networkInfo),
      http.post("*/v1/transaction/submit", endpoints.submit),
    );
  });

  afterEach(() => modalsRoot.remove());

  it.each([
    ["no vote delegation", { dRepHex: undefined }],
    ["a retired DRep", { dRepHex: DREP_HEX, dRepRetired: true }],
  ])("should send only an Abstain vote when the account has %s", async (_name, delegation) => {
    const account = makeAccount(delegation);
    const rendered = await openUndelegation(account);

    expect(screen.getByText(PREPARE_REASON)).toBeVisible();
    await waitFor(() =>
      expect(screen.getByTestId("cardano-prepare-undelegation-fee")).toHaveTextContent(/0\.\d+/),
    );
    await continueToDevice(rendered);

    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
    expect(signedCertificates()).toEqual([
      expect.objectContaining({
        type: "VOTE_DELEGATION",
        params: expect.objectContaining({ dRep: { type: "ABSTAIN" } }),
      }),
    ]);
    const { outputs, withdrawals } = mockSigner.sign.mock.calls[0][0].transaction;
    expect(withdrawals).toHaveLength(0);
    expect(outputs).toHaveLength(1);
    expect(outputs[0].destination.isDeviceOwnedAddress).toBe(true);
    const [stored] = accountsSelector(rendered.store.getState());
    expect(stored.pendingOperations).toEqual([
      expect.objectContaining({ type: "DELEGATE_VOTE", hash: "tx-hash" }),
    ]);
  });

  it.each([
    ["an effective vote", { dRepHex: ABSTAIN_HEX }, 1],
    ["an unknown DRep status", { dRepHex: DREP_HEX }, 1],
    ["no rewards", { dRepHex: undefined, rewards: new BigNumber(0) }, 0],
  ])("should undelegate directly with %s", async (_name, delegation, withdrawalCount) => {
    const rendered = await openUndelegation(makeAccount(delegation));

    expect(screen.getByText(UNDELEGATE_MESSAGE)).toBeVisible();
    await continueToDevice(rendered);

    expect(await screen.findByText("You have successfully un delegated")).toBeVisible();
    expect(signedCertificates()).toHaveLength(1);
    expect(signedCertificates()[0].type).toMatch(/DEREGISTRATION/);
    expect(mockSigner.sign.mock.calls[0][0].transaction.withdrawals).toHaveLength(withdrawalCount);
  });

  it("should show no fee and keep Continue off while the fee is loading", async () => {
    endpoints.networkInfo.mockImplementation(() => new Promise(() => {}));
    await openUndelegation(makeAccount());

    expect(screen.getByTestId("cardano-prepare-undelegation-fee")).toHaveTextContent(/^-$/);
    expect(getContinue()).toBeDisabled();
  });

  it.each([
    ["the preparation", { dRepHex: undefined }],
    ["the undelegation", { dRepHex: ABSTAIN_HEX }],
  ])("should show a network error on the summary of %s", async (_name, delegation) => {
    endpoints.networkInfo.mockImplementation(() =>
      HttpResponse.json({ error: "backend is down" }, { status: 500 }),
    );
    await openUndelegation(makeAccount(delegation));

    expect(await screen.findByText(/backend is down/)).toBeVisible();
    expect(getContinue()).toBeDisabled();
  });

  it.each([
    ["cannot pay the fee", 1000],
    ["would have no ADA left to undelegate", 1e6],
  ])("should offer ways to add funds when the account %s", async (_name, amount) => {
    const account = makeAccount();
    const [utxo] = account.cardanoResources.utxos;
    account.cardanoResources.utxos = [{ ...utxo, amount: new BigNumber(amount) }];
    await openUndelegation(account);

    expect(await screen.findByText(/deposit/i)).toBeVisible();
    expect(screen.getByTestId("cardano-prepare-undelegation-fee")).toHaveTextContent(/^-$/);
    expect(getContinue()).toBeDisabled();
  });

  it("should send no second vote while a transaction waits for confirmation", async () => {
    await openUndelegation(makeAccount({}, { pendingOperations: [operation({})] }));

    expect(screen.getByText(/A transaction is waiting for confirmation/)).toBeVisible();
    expect(getContinue()).toBeDisabled();
  });

  it.each([
    ["the preparation", { dRepHex: undefined }],
    ["the undelegation", { dRepHex: ABSTAIN_HEX }],
  ])("should keep syncing while %s waits for a pending operation", async (_name, delegation) => {
    const account = makeAccount(delegation, { pendingOperations: [operation({})] });
    const rendered = await openUndelegation(account);
    expect(screen.queryByTestId("sync-paused")).toBeNull();

    await updateStoredAccount(rendered, account, { pendingOperations: [] });

    expect(await screen.findByTestId("sync-paused")).toBeInTheDocument();
    await waitFor(() => expect(getContinue()).toBeEnabled());
  });

  it("should leave the device step and withdraw the new amount when the rewards change", async () => {
    mockSigner.sign.mockImplementationOnce(() => new Promise(() => {}));
    const account = makeAccount({ dRepHex: ABSTAIN_HEX });
    const rendered = await openUndelegation(account);
    await continueToDevice(rendered);
    expect(await screen.findByTestId("device-action")).toBeInTheDocument();
    await waitFor(() => expect(mockSigner.sign).toHaveBeenCalledTimes(1));

    await updateStoredAccount(
      rendered,
      account,
      withDelegation(account, { dRepHex: ABSTAIN_HEX, rewards: new BigNumber(7e6) }),
    );

    expect(await screen.findByText(UNDELEGATE_MESSAGE)).toBeVisible();
    expect(screen.queryByTestId("device-action")).toBeNull();
    await continueToDevice(rendered);
    expect(await screen.findByText("You have successfully un delegated")).toBeVisible();
    const [withdrawal] = mockSigner.sign.mock.calls[1][0].transaction.withdrawals;
    expect(withdrawal.amount).toBe("7000000");
  });

  it("should warn about another fee when the history already contains an Abstain vote", async () => {
    const vote = operation({ type: "DELEGATE_VOTE", extra: { voteTarget: { type: "abstain" } } });
    await openUndelegation(makeAccount({}, { operations: [vote] }));

    expect(screen.getByText(/Your history already contains an Abstain vote/)).toBeVisible();
    await waitFor(() => expect(getContinue()).toBeEnabled());
  });

  it("should switch to the undelegation when a sync shows the vote", async () => {
    const account = makeAccount();
    const rendered = await openUndelegation(account);
    expect(screen.getByText(PREPARE_REASON)).toBeVisible();

    await updateStoredAccount(rendered, account, withDelegation(account, { dRepHex: ABSTAIN_HEX }));

    expect(await screen.findByText(UNDELEGATE_MESSAGE)).toBeVisible();
    await continueToDevice(rendered);
    expect(await screen.findByText("You have successfully un delegated")).toBeVisible();
    expect(signedCertificates()[0].type).toMatch(/DEREGISTRATION/);
  });

  it("should leave the device step when a pending operation appears before signing", async () => {
    mockSigner.sign.mockImplementation(() => new Promise(() => {}));
    const account = makeAccount();
    const rendered = await openUndelegation(account);
    await continueToDevice(rendered);
    expect(await screen.findByTestId("device-action")).toBeInTheDocument();

    await updateStoredAccount(rendered, account, { pendingOperations: [operation({})] });

    expect(await screen.findByText(/A transaction is waiting for confirmation/)).toBeVisible();
    expect(screen.queryByTestId("device-action")).toBeNull();
    expect(endpoints.submit).not.toHaveBeenCalled();
  });

  it("should leave the device step of a retry when a pending operation appears", async () => {
    endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
    const account = makeAccount();
    const rendered = await openUndelegation(account);
    await continueToDevice(rendered);
    await rendered.user.click(await screen.findByRole("button", { name: "Retry" }));
    mockSigner.sign.mockImplementation(() => new Promise(() => {}));
    await continueToDevice(rendered);
    expect(await screen.findByTestId("device-action")).toBeInTheDocument();

    await updateStoredAccount(rendered, account, { pendingOperations: [operation({})] });

    expect(await screen.findByText(/A transaction is waiting for confirmation/)).toBeVisible();
    expect(endpoints.submit).toHaveBeenCalledTimes(1);
  });

  it("should offer to prepare when the undelegation with an unknown vote is rejected", async () => {
    endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
    const rendered = await openUndelegation(makeAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered);

    expect(
      await screen.findByText(/may have rejected the transaction because your vote delegation/),
    ).toBeVisible();
    await rendered.user.click(screen.getByRole("button", { name: "Prepare undelegation" }));

    expect(await screen.findByText(PREPARE_REASON)).toBeVisible();
    await continueToDevice(rendered);
    expect(await screen.findByText("Undelegation prepared")).toBeVisible();
    expect(signedCertificates(1)[0]).toMatchObject({
      type: "VOTE_DELEGATION",
      params: { dRep: { type: "ABSTAIN" } },
    });
  });

  it.each([
    ["the backend fails", () => HttpResponse.json({ error: "bad gateway" }, { status: 502 })],
    ["the network is down", () => HttpResponse.error()],
  ])("should not offer to replace an unknown vote when %s", async (_name, respond) => {
    endpoints.submit.mockImplementationOnce(respond);
    const rendered = await openUndelegation(makeAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered);

    expect(await screen.findByRole("button", { name: "Retry" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Prepare undelegation" })).toBeNull();
    expect(screen.queryByText(/may have rejected the transaction/)).toBeNull();
  });

  it.each([
    ["the vote is effective", { dRepHex: ABSTAIN_HEX }],
    ["the account has no rewards", { dRepHex: DREP_HEX, rewards: new BigNumber(0) }],
  ])("should not offer to prepare a rejected undelegation when %s", async (_n, delegation) => {
    endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
    const rendered = await openUndelegation(makeAccount(delegation));
    await continueToDevice(rendered);

    expect(await screen.findByRole("button", { name: "Retry" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Prepare undelegation" })).toBeNull();
  });

  it("should not offer to prepare when the user refuses the undelegation on the device", async () => {
    mockSigner.sign.mockRejectedValue(
      Object.assign(new Error("refused"), { name: "UserRefusedOnDevice" }),
    );
    const rendered = await openUndelegation(makeAccount({ dRepHex: DREP_HEX }));
    await continueToDevice(rendered);

    expect(await screen.findByRole("button", { name: "Retry" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Prepare undelegation" })).toBeNull();
  });

  it("should offer ways to add funds when no UTXO is left to undelegate", async () => {
    const account = makeAccount({ dRepHex: ABSTAIN_HEX });
    account.cardanoResources.utxos = [];
    await openUndelegation(account);

    expect(await screen.findByText(/insufficient to pay for the network fees/)).toBeVisible();
    expect(getContinue()).toBeDisabled();
  });

  it("should show a network error over an earlier lack of funds", async () => {
    const account = makeAccount({ dRepHex: ABSTAIN_HEX });
    const { cardanoResources } = account;
    const rendered = await openUndelegation({
      ...account,
      cardanoResources: { ...cardanoResources, utxos: [] },
    });
    expect(await screen.findByText(/insufficient to pay for the network fees/)).toBeVisible();
    endpoints.networkInfo.mockImplementation(() =>
      HttpResponse.json({ error: "backend is down" }, { status: 500 }),
    );

    await updateStoredAccount(rendered, account, { cardanoResources });

    expect(await screen.findByText(/backend is down/)).toBeVisible();
    expect(screen.queryByText(/insufficient to pay for the network fees/)).toBeNull();
    expect(screen.queryByText(FUNDS_ERROR)).toBeNull();
  });

  it("should not mention the vote delegation when the feature flag is off", async () => {
    await openUndelegation(makeAccount({ dRepHex: ABSTAIN_HEX }));

    expect(screen.getByText(UNDELEGATE_MESSAGE)).toBeVisible();
    expect(screen.queryByText(VOTE_ENDS)).toBeNull();
  });

  describe("without a pool", () => {
    it("should stop the vote delegation and recover the deposit and the rewards", async () => {
      const account = makeAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX });
      const rendered = await stopVoteDelegation(account);

      expect(screen.getByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.getByText(VOTE_ENDS)).toBeVisible();
      expect(screen.getByTestId("undelegate-deposit-refund")).toHaveTextContent(/^2\D/);
      expect(screen.getByTestId("undelegate-withdrawn-rewards")).toHaveTextContent(/^5\D/);
      await continueToDevice(rendered);

      expect(await screen.findByText(STOP_SENT)).toBeVisible();
      expect(signedCertificates()).toHaveLength(1);
      expect(signedCertificates()[0].type).toMatch(/DEREGISTRATION/);
      expect(signedCertificates()[0].params.deposit).toBe("2000000");
      expect(mockSigner.sign.mock.calls[0][0].transaction.withdrawals).toHaveLength(1);
      const [stored] = accountsSelector(rendered.store.getState());
      expect(stored.pendingOperations).toEqual([expect.objectContaining({ type: "UNDELEGATE" })]);
    });

    it("should keep the success text when a sync removes the delegation", async () => {
      const account = makeAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX });
      const rendered = await stopVoteDelegation(account);
      await continueToDevice(rendered);
      expect(await screen.findByText(STOP_SENT)).toBeVisible();

      await updateStoredAccount(
        rendered,
        account,
        withDelegation(account, {
          ...NO_POOL,
          status: false,
          deposit: "0",
          rewards: new BigNumber(0),
        }),
      );

      expect(screen.getByText(STOP_SENT)).toBeVisible();
      expect(screen.getByText("Start vote delegation")).toBeInTheDocument();
    });

    it("should recover the deposit when a retired DRep ended the vote delegation", async () => {
      const rendered = await recoverDeposit(
        makeAccount({
          ...NO_POOL,
          dRepHex: DREP_HEX,
          dRepRetired: true,
          rewards: new BigNumber(0),
        }),
      );

      expect(screen.getByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.queryByText(VOTE_ENDS)).toBeNull();
      expect(screen.queryByText(VOTE_MAY_END)).toBeNull();
      expect(screen.queryByTestId("undelegate-withdrawn-rewards")).toBeNull();
      await continueToDevice(rendered);

      expect(await screen.findByText("Deposit recovery sent")).toBeVisible();
      expect(signedCertificates()[0].type).toMatch(/DEREGISTRATION/);
    });

    it("should prepare first, then say that the recovery ends the new vote delegation", async () => {
      const account = makeAccount(NO_POOL);
      const rendered = await recoverDeposit(account);
      expect(screen.getByText(PREPARE_RECOVERY_REASON)).toBeVisible();

      await updateStoredAccount(
        rendered,
        account,
        withDelegation(account, { ...NO_POOL, dRepHex: ABSTAIN_HEX }),
      );

      expect(await screen.findByText(DEPOSIT_MESSAGE)).toBeVisible();
      expect(screen.getByText(VOTE_ENDS)).toBeVisible();
      await continueToDevice(rendered);
      expect(await screen.findByText("Deposit recovery sent")).toBeVisible();
    });

    it("should return to a pool review when a pool appears on the device step", async () => {
      mockSigner.sign.mockImplementationOnce(() => new Promise(() => {}));
      const account = makeAccount({ ...NO_POOL, dRepHex: ABSTAIN_HEX });
      const rendered = await stopVoteDelegation(account);
      await continueToDevice(rendered);
      expect(await screen.findByTestId("device-action")).toBeInTheDocument();

      await updateStoredAccount(
        rendered,
        account,
        withDelegation(account, { dRepHex: ABSTAIN_HEX }),
      );

      expect(await screen.findByText(UNDELEGATE_MESSAGE)).toBeVisible();
      expect(screen.queryByText(DEPOSIT_MESSAGE)).toBeNull();
      expect(screen.queryByTestId("device-action")).toBeNull();
    });

    it("should offer to prepare when the network rejects an unknown vote delegation", async () => {
      endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
      const rendered = await stopVoteDelegation(makeAccount({ ...NO_POOL, dRepHex: DREP_HEX }));
      expect(screen.getByText(VOTE_MAY_END)).toBeVisible();
      await continueToDevice(rendered);

      await rendered.user.click(
        await screen.findByRole("button", { name: "Prepare deposit recovery" }),
      );

      expect(await screen.findByText(PREPARE_RECOVERY_REASON)).toBeVisible();
      await continueToDevice(rendered);
      expect(await screen.findByText("Deposit recovery prepared")).toBeVisible();
    });
  });

  describe("reward claim", () => {
    const PREPARE_CLAIM_REASON = /Cardano lets you claim rewards only when/;
    const PENDING_ERROR = "There is a pending operation for this account.";
    const UNKNOWN_WARNING = "The network may reject this claim";
    const REJECTED = /may have rejected the transaction because your vote delegation/;

    const effective = () => makeAccount({ dRepHex: ABSTAIN_HEX });
    const unknown = () => makeAccount({ dRepHex: DREP_HEX });

    it("should send one withdrawal and no certificate", async () => {
      const rendered = await openClaim(effective());
      expect(getRewardsRow()).toHaveTextContent(/^5\D/);
      await waitFor(() => expect(getFeeRow()).toHaveTextContent(/0\.\d+/));
      expect(screen.queryByTestId("undelegate-deposit-refund")).toBeNull();
      expect(screen.queryByText(UNDELEGATE_MESSAGE)).toBeNull();
      expect(screen.queryByText(UNKNOWN_WARNING)).toBeNull();
      await continueToDevice(rendered);

      expect(await screen.findByText("Reward claim sent")).toBeVisible();
      expect(signedCertificates()).toHaveLength(0);
      const { withdrawals } = mockSigner.sign.mock.calls[0][0].transaction;
      expect(withdrawals).toEqual([expect.objectContaining({ amount: "5000000" })]);
      const [stored] = accountsSelector(rendered.store.getState());
      expect(stored.pendingOperations).toEqual([
        expect.objectContaining({ type: "WITHDRAW_UNBONDED", hash: "tx-hash" }),
      ]);
      expect(track).toHaveBeenCalledWith("claim_rewards_completed", {
        flow: "stake",
        action: "claim_rewards",
        currency: "ADA",
        source: "Account Page",
      });
      for (const name of ["Step Summary", "Step Confirmed"]) {
        expect(trackPage).toHaveBeenCalledWith(
          expect.objectContaining({
            category: "Cardano claim rewards",
            name,
            props: expect.objectContaining({
              action: "claim_rewards",
              currency: "cardano",
              source: "Account Page",
            }),
          }),
          expect.anything(),
        );
      }
    });

    it("should prepare with an Abstain vote first when no vote is effective", async () => {
      const rendered = await openClaim(makeAccount({ dRepHex: undefined }));
      expect(screen.getByText(PREPARE_CLAIM_REASON)).toBeVisible();
      await continueToDevice(rendered);

      expect(await screen.findByText("Reward claim prepared")).toBeVisible();
      expect(signedCertificates()).toEqual([
        expect.objectContaining({
          type: "VOTE_DELEGATION",
          params: expect.objectContaining({ dRep: { type: "ABSTAIN" } }),
        }),
      ]);
      expect(mockSigner.sign.mock.calls[0][0].transaction.withdrawals).toHaveLength(0);
      expect(track).not.toHaveBeenCalledWith("claim_rewards_completed", expect.anything());
    });

    it("should warn that the network may reject a claim with an unknown vote", async () => {
      await openClaim(unknown());

      expect(await screen.findByText(UNKNOWN_WARNING)).toBeVisible();
      await waitFor(() => expect(getContinue()).toBeEnabled());
    });

    it("should warn about an abnormally high network fee", async () => {
      const protocolParams = { ...getProtocolParamsFixture(), minFeeB: "6000000" };
      endpoints.networkInfo.mockImplementation(() => HttpResponse.json({ protocolParams }));
      const account = effective();
      account.cardanoResources.protocolParams = protocolParams;
      await openClaim(account);

      expect(await screen.findByText("Abnormally high network fees.")).toBeVisible();
      await waitFor(() => expect(getContinue()).toBeEnabled());
    });

    it("should explain a pending operation and keep Continue off", async () => {
      const account = effective();
      const rendered = await openClaim(account);
      await waitFor(() => expect(getContinue()).toBeEnabled());

      await updateStoredAccount(rendered, account, { pendingOperations: [operation({})] });

      expect(await screen.findByText(PENDING_ERROR)).toBeVisible();
      expect(getContinue()).toBeDisabled();
    });

    it("should say that there is nothing to claim when a sync removes the delegation", async () => {
      const account = effective();
      const rendered = await openClaim(account);
      await waitFor(() => expect(getContinue()).toBeEnabled());

      await updateStoredAccount(rendered, account, {
        cardanoResources: { ...account.cardanoResources, delegation: undefined },
      });

      expect(await screen.findByText("There are no rewards to claim")).toBeVisible();
      expect(getContinue()).toBeDisabled();
    });

    it("should warn about another fee when the history already holds an Abstain vote", async () => {
      const vote = operation({ type: "DELEGATE_VOTE", extra: { voteTarget: { type: "abstain" } } });
      await openClaim(makeAccount({ dRepHex: undefined }, { operations: [vote] }));

      expect(screen.getByText(/Your history already contains an Abstain vote/)).toBeVisible();
      await waitFor(() => expect(getContinue()).toBeEnabled());
    });

    it("should sync after a rejection, then claim the synced rewards", async () => {
      const account = unknown();
      const rendered = await openClaim(account);
      await claimAndGetRejected(rendered);
      expect(mockSyncOnMount).toHaveBeenCalledWith({ priority: 100, accountId: account.id });

      await finishSync(
        rendered,
        account,
        withDelegation(account, { dRepHex: DREP_HEX, rewards: new BigNumber(7e6) }),
      );
      expect(screen.getByText(REJECTED)).toBeVisible();
      const feeRequests = endpoints.networkInfo.mock.calls.length;
      await rendered.user.click(getRetry());
      await continueToDevice(rendered);

      expect(await screen.findByText("Reward claim sent")).toBeVisible();
      expect(endpoints.networkInfo.mock.calls.length).toBeGreaterThan(feeRequests);
      expect(mockSigner.sign.mock.calls[1][0].transaction.withdrawals).toEqual([
        expect.objectContaining({ amount: "7000000" }),
      ]);
    });

    it("should offer the Abstain step only after a sync that follows the rejection", async () => {
      const account = unknown();
      const rendered = await openClaim(account);
      await claimAndGetRejected(rendered);
      expect(queryPrepareClaim()).toBeNull();
      expect(screen.queryByText(REJECTED)).toBeNull();

      await finishSync(rendered, account);
      await rendered.user.click(screen.getByRole("button", { name: "Prepare reward claim" }));

      expect(await screen.findByText(PREPARE_CLAIM_REASON)).toBeVisible();
      expect(screen.getByText(/replaces any vote delegation you have/)).toBeVisible();
      await continueToDevice(rendered);
      expect(await screen.findByText("Reward claim prepared")).toBeVisible();
    });

    it("should not take a sync that ended before the rejection for the one after it", async () => {
      const account = unknown();
      const rendered = await openClaim(account);
      endpoints.submit.mockImplementationOnce(async () => {
        await updateStoredAccount(rendered, account, { lastSyncDate: new Date() });
        return rejectedByNetwork();
      });
      await continueToDevice(rendered);

      await waitFor(() => expect(getRetry()).toBeVisible());
      expect(queryPrepareClaim()).toBeNull();
    });

    it("should open the Abstain step on retry when the sync shows no effective vote", async () => {
      const account = unknown();
      const rendered = await openClaim(account);
      await claimAndGetRejected(rendered);
      await finishSync(
        rendered,
        account,
        withDelegation(account, { dRepHex: DREP_HEX, dRepRetired: true }),
      );
      expect(queryPrepareClaim()).toBeNull();

      await rendered.user.click(getRetry());

      expect(await screen.findByText(PREPARE_CLAIM_REASON)).toBeVisible();
    });

    it("should offer only Retry when the sync does not move the sync date", async () => {
      const account = unknown();
      const rendered = await openClaim(account);
      await claimAndGetRejected(rendered);

      await updateStoredAccount(rendered, account, {
        lastSyncDate: new Date(account.lastSyncDate.getTime()),
      });

      expect(queryPrepareClaim()).toBeNull();
      await rendered.user.click(getRetry());
      await waitFor(() => expect(getContinue()).toBeEnabled());
    });

    it("should give a rejected Abstain step the plain Retry", async () => {
      endpoints.submit.mockImplementationOnce(() => rejectedByNetwork());
      const rendered = await openClaim(makeAccount({ dRepHex: undefined }));
      await continueToDevice(rendered);

      expect(await screen.findByRole("button", { name: "Retry" })).toBeEnabled();
      expect(queryPrepareClaim()).toBeNull();
      expect(mockSyncOnMount).not.toHaveBeenCalled();
    });

    it("should return to the summary when the rewards change on the device step", async () => {
      mockSigner.sign.mockImplementationOnce(() => new Promise(() => {}));
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered);
      expect(await screen.findByTestId("device-action")).toBeInTheDocument();

      await updateStoredAccount(
        rendered,
        account,
        withDelegation(account, { dRepHex: ABSTAIN_HEX, rewards: new BigNumber(7e6) }),
      );

      await waitFor(() => expect(getRewardsRow()).toHaveTextContent(/^7\D/));
      expect(screen.queryByTestId("device-action")).toBeNull();
    });

    it("should show the warning before signing when the vote becomes unknown", async () => {
      mockSigner.sign.mockImplementationOnce(() => new Promise(() => {}));
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered);
      expect(await screen.findByTestId("device-action")).toBeInTheDocument();

      await updateStoredAccount(rendered, account, withDelegation(account, { dRepHex: DREP_HEX }));

      expect(await screen.findByText(UNKNOWN_WARNING)).toBeVisible();
      expect(screen.queryByTestId("device-action")).toBeNull();
    });

    it("should not offer to prepare again when the vote becomes unknown before a rejection", async () => {
      const account = makeAccount({ dRepHex: DREP_HEX, dRepRetired: true });
      const rendered = await openClaim(account);
      endpoints.submit.mockImplementationOnce(async () => {
        await updateStoredAccount(
          rendered,
          account,
          withDelegation(account, { dRepHex: DREP_HEX }),
        );
        return rejectedByNetwork();
      });
      await continueToDevice(rendered);

      await waitFor(() => expect(getRetry()).toBeVisible());
      expect(queryPrepareClaim()).toBeNull();
    });

    it("should stay on the device step when only the pool changes", async () => {
      mockSigner.sign.mockImplementationOnce(() => new Promise(() => {}));
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered);
      expect(await screen.findByTestId("device-action")).toBeInTheDocument();

      await updateStoredAccount(
        rendered,
        account,
        withDelegation(account, { dRepHex: ABSTAIN_HEX, poolId: "other-pool" }),
      );

      expect(screen.getByTestId("device-action")).toBeInTheDocument();
    });

    it.each([
      ["the claim", ABSTAIN_HEX],
      ["its preparation", undefined],
    ])(
      "should show only the funds error when the fee for %s is too high",
      async (_name, dRepHex) => {
        const account = makeAccount({ dRepHex });
        account.cardanoResources.utxos = [];
        await openClaim(account);

        expect(await screen.findByText(FUNDS_ERROR)).toBeVisible();
        expect(screen.queryByText(/unstake/)).toBeNull();
        expect(getContinue()).toBeDisabled();
      },
    );

    it("should leave the device step when a pending operation appears", async () => {
      mockSigner.sign.mockImplementation(() => new Promise(() => {}));
      const account = effective();
      const rendered = await openClaim(account);
      await continueToDevice(rendered);
      expect(await screen.findByTestId("device-action")).toBeInTheDocument();

      await updateStoredAccount(rendered, account, { pendingOperations: [operation({})] });

      expect(await screen.findByText(PENDING_ERROR)).toBeVisible();
      expect(screen.queryByTestId("device-action")).toBeNull();
      expect(getContinue()).toBeDisabled();
    });
  });

  it("should say that a pool undelegation also ends the vote delegation", async () => {
    const rendered = renderVoteAccount(makeAccount({ dRepHex: ABSTAIN_HEX }));
    const [poolMenu] = screen.getAllByRole("button", { name: "Manage" });
    await rendered.user.click(poolMenu);
    await rendered.user.click(await screen.findByRole("menuitem", { name: "End delegation" }));

    expect(await screen.findByText(UNDELEGATE_MESSAGE)).toBeVisible();
    expect(screen.getByText(VOTE_ENDS)).toBeVisible();
  });
});
