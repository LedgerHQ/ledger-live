import { genTokenAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { DisabledTransactionBroadcastError } from "@ledgerhq/live-common/errors";
import { useBroadcast } from "@ledgerhq/live-common/hooks/useBroadcast";
import { usdcToken } from "@ledgerhq/live-common/modularDrawer/__mocks__/currencies.mock";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { renderHook, waitFor } from "tests/testSetup";
import { isBroadcastDisabled } from "LLD/features/Perps/utils/isBroadcastDisabled";
import { mevProtectionSelector } from "~/renderer/reducers/settings";
import { ExchangeDeviceSession } from "../session";
import { exchangeRequest, fromAccount, toAccount } from "../utils/exchangeRequest.mock";
import { useExchangeBroadcast } from "./useExchangeBroadcast";

const mockSync = jest.fn();
jest.mock("~/renderer/hooks/useSyncAccountsById", () => ({ useSyncAccountsById: () => mockSync }));
jest.mock("LLD/features/Perps/utils/isBroadcastDisabled", () => ({
  isBroadcastDisabled: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => ({ useBroadcast: jest.fn() }));

const operation: Operation = {
  ...fromAccount.operations[0],
  id: "exchange-operation",
  hash: "broadcast-hash",
  blockHeight: null,
  blockHash: null,
};
const signedOperation = { operation: { ...operation, hash: "" }, signature: "signature" };
const broadcast = jest.fn<Promise<Operation>, [SignedOperation]>();

async function prepareBroadcast(exchangeParams = exchangeRequest()) {
  const release = jest.fn();
  const onSuccess = jest.fn();
  const onCancel = jest.fn();
  const input = Promise.resolve({
    appName: "Exchange",
    dependencies: [],
    requireLatestFirmware: true,
  });
  const session = new ExchangeDeviceSession(
    new AbortController().signal,
    { id: "swap", name: "Swap" },
    release,
    () => input,
  );
  session.confirm({ exchangeParams, onSuccess, onCancel }, false);
  await input;
  const confirm = session.getSnapshot()?.phase;
  if (confirm?.step !== "confirm") throw new Error("Expected confirmation phase");
  session.record(confirm, { status: "signed", signedOperation });
  session.completePhase(confirm);
  const phase = session.getSnapshot()?.phase;
  if (phase?.step !== "broadcast") throw new Error("Expected broadcast phase");

  const mount = () => {
    return renderHook(() => useExchangeBroadcast(phase, session), {
      initialState: { accounts: [fromAccount, toAccount] },
    });
  };
  return { mount, session, onSuccess, onCancel, release };
}

describe("useExchangeBroadcast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useBroadcast).mockImplementation(({ beforeBroadcast }) => signed => {
      beforeBroadcast?.();
      return broadcast(signed);
    });
    jest.mocked(isBroadcastDisabled).mockReturnValue(false);
    broadcast.mockResolvedValue(operation);
  });

  it("should not submit a phase cancelled before the broadcast effect", async () => {
    const { session, mount, onCancel } = await prepareBroadcast();
    session.cancel();
    mount();
    expect(broadcast).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mockSync).not.toHaveBeenCalled();
  });

  it("should cancel while the account bridge is loading, before submission", async () => {
    jest.mocked(useBroadcast).mockImplementation(({ beforeBroadcast }) => async signed => {
      await Promise.resolve();
      beforeBroadcast?.();
      return broadcast(signed);
    });
    const { session, mount, onCancel, onSuccess } = await prepareBroadcast();
    mount();
    session.cancel();
    await Promise.resolve();
    await Promise.resolve();
    expect(broadcast).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSync).not.toHaveBeenCalled();
  });

  it("should persist one swap and settle the original request after teardown", async () => {
    const { mount, session, onSuccess, onCancel, release } = await prepareBroadcast();
    const { store, unmount } = mount();
    unmount();
    mount().unmount();
    session.cancel();
    expect(onSuccess).not.toHaveBeenCalled();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast).toHaveBeenCalledWith(signedOperation);
    expect(useBroadcast).toHaveBeenCalledWith(
      expect.objectContaining({
        broadcastConfig: {
          mevProtected: mevProtectionSelector(store.getState()),
          sponsored: true,
          source: { type: "swap", name: "changelly" },
        },
      }),
    );
    expect(store.getState().accounts[0].swapHistory).toEqual([
      expect.objectContaining({
        swapId: "swap-123",
        operationId: operation.id,
        receiverAccountId: toAccount.id,
      }),
    ]);
    expect(store.getState().accounts[0].pendingOperations).toContainEqual(operation);
    expect(mockSync).toHaveBeenCalledTimes(1);
    expect(mockSync).toHaveBeenCalledWith([fromAccount.id, toAccount.id]);
    expect(onSuccess).toHaveBeenCalledWith(operation);
    expect(onCancel).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalledWith();
  });

  it("should reject once without updates when the broadcast fails after teardown", async () => {
    broadcast.mockRejectedValueOnce("broadcast failed");
    const { mount, session, onSuccess, onCancel } = await prepareBroadcast();
    const { store, unmount } = mount();
    unmount();
    session.cancel();
    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    expect(onCancel).toHaveBeenCalledWith(new Error("broadcast failed"));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSync).not.toHaveBeenCalled();
    expect(store.getState().accounts[0].swapHistory).toHaveLength(0);
  });

  it("should sync a shared parent only once for token swaps", async () => {
    const token = genTokenAccount(0, fromAccount, usdcToken);
    const request = exchangeRequest();
    request.exchange = {
      ...request.exchange,
      toAccount: token,
      toCurrency: token.token,
      toParentAccount: fromAccount,
    };
    const { mount, onSuccess } = await prepareBroadcast(request);
    mount();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(operation));
    expect(mockSync).toHaveBeenCalledWith([fromAccount.id]);
  });

  it.each([ExchangeType.SELL, ExchangeType.SELL_NG])(
    "should record Sell %s on its parent",
    async type => {
      const request = exchangeRequest(type);
      request.exchange = {
        fromAccount: genTokenAccount(0, fromAccount, usdcToken),
        fromCurrency: usdcToken,
        fromParentAccount: fromAccount,
      };
      const { mount, onSuccess } = await prepareBroadcast(request);
      const { store } = mount();
      await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(operation));
      expect(store.getState().accounts[0].sellOperationIds).toContain(operation.id);
      expect(mockSync).toHaveBeenCalledWith([fromAccount.id]);
    },
  );

  it("should sync Fund without recording a Sell", async () => {
    const { mount, onSuccess } = await prepareBroadcast(exchangeRequest(ExchangeType.FUND));
    const { store } = mount();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(operation));
    expect(store.getState().accounts[0].sellOperationIds).toEqual(fromAccount.sellOperationIds);
    expect(mockSync).toHaveBeenCalledWith([fromAccount.id]);
  });

  it("should simulate a disabled swap without adding it to history", async () => {
    jest.mocked(isBroadcastDisabled).mockReturnValue(true);
    const request = exchangeRequest();
    const { mount, onSuccess, release } = await prepareBroadcast(request);
    const { store } = mount();
    expect(onSuccess).toHaveBeenCalledWith(signedOperation.operation);
    expect(release).toHaveBeenCalledWith(request);
    expect(broadcast).not.toHaveBeenCalled();
    expect(store.getState().accounts[0].swapHistory).toHaveLength(0);
    expect(mockSync).toHaveBeenCalledWith([fromAccount.id, toAccount.id]);
  });

  it.each([ExchangeType.SELL, ExchangeType.FUND])(
    "should reject disabled exchange %s without a record",
    async type => {
      jest.mocked(isBroadcastDisabled).mockReturnValue(true);
      const { mount, onCancel, onSuccess } = await prepareBroadcast(exchangeRequest(type));
      const { store } = mount();
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledWith(expect.any(DisabledTransactionBroadcastError));
      expect(onSuccess).not.toHaveBeenCalled();
      expect(broadcast).not.toHaveBeenCalled();
      expect(mockSync).not.toHaveBeenCalled();
      expect(store.getState().accounts[0].sellOperationIds).toEqual(fromAccount.sellOperationIds);
    },
  );
});
