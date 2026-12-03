import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { mockAccountStatus, mockAssetStatus } from "@domain/entity-account-status/schema.mock";
import { toReceiveScreenState, type ReceiveKindRead } from "../toReceiveScreenState";

const loaded = <T>(data: T): ReceiveKindRead<T> => ({ data, pending: false, error: undefined });
const unread: ReceiveKindRead<never> = { data: undefined, pending: false, error: undefined };
const pending: ReceiveKindRead<never> = { data: undefined, pending: true, error: undefined };
const refreshing = <T>(data: T): ReceiveKindRead<T> => ({ data, pending: true, error: undefined });
const failed = (error: unknown): ReceiveKindRead<never> => ({
  data: undefined,
  pending: false,
  error,
});

const receive = mockAccountReceive();
const used = mockAccountStatus();
const onboarding = mockAccountStatus({ used: false, gate: { type: "onboarding" } });
const toActivate = mockAssetStatus({ gate: { type: "activation" } });
const noGate = loaded(mockAssetStatus());
const receiveError = { name: "Error", message: "no address yet" };
const accountStatusError = { name: "Error", message: "status down" };
const assetStatusError = { name: "Error", message: "asset down" };

describe("toReceiveScreenState", () => {
  it("should be ready once every kind is read and the asset has no gate", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountStatus: loaded(used),
        assetStatus: noGate,
      }),
    ).toEqual({ type: "ready", receive });
  });

  it.each([
    ["unread", unread],
    ["pending", pending],
  ])("should be ready without waiting for an %s accountStatus", (_case, accountStatus) => {
    expect(
      toReceiveScreenState({ receive: loaded(receive), accountStatus, assetStatus: noGate }),
    ).toEqual({ type: "ready", receive });
  });

  it("should switch from ready to onboarding once accountStatus answers with that gate", () => {
    const reads = { receive: loaded(receive), assetStatus: noGate };
    expect(toReceiveScreenState({ ...reads, accountStatus: pending })).toEqual({
      type: "ready",
      receive,
    });
    expect(toReceiveScreenState({ ...reads, accountStatus: loaded(onboarding) })).toEqual({
      type: "onboardingRequired",
    });
  });

  it("should stay ready when the accountStatus read fails", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountStatus: failed(accountStatusError),
        assetStatus: noGate,
      }),
    ).toEqual({ type: "ready", receive });
  });

  it("should wait for a pending accountStatus when receive failed, then ask to onboard", () => {
    const reads = { receive: failed(receiveError), assetStatus: noGate };
    expect(toReceiveScreenState({ ...reads, accountStatus: pending })).toEqual({
      type: "loading",
    });
    expect(toReceiveScreenState({ ...reads, accountStatus: loaded(onboarding) })).toEqual({
      type: "onboardingRequired",
    });
  });

  it("should ask to activate the token without waiting for accountStatus", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountStatus: pending,
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it("should load before any read is requested", () => {
    expect(
      toReceiveScreenState({ receive: unread, accountStatus: unread, assetStatus: unread }),
    ).toEqual({ type: "loading" });
  });

  it.each([
    ["receive", { receive: pending, accountStatus: loaded(used), assetStatus: noGate }],
    [
      "assetStatus",
      { receive: loaded(receive), accountStatus: loaded(used), assetStatus: pending },
    ],
  ])("should load while %s has no answer yet", (_kind, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "loading" });
  });

  it("should ask to onboard the account, even when its receive read failed", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountStatus: loaded(onboarding),
        assetStatus: noGate,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it("should ask to onboard the account while the asset status is still read", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountStatus: loaded(onboarding),
        assetStatus: pending,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it.each([
    [
      "receive failed while accountStatus",
      { receive: failed(receiveError), accountStatus: pending, assetStatus: noGate },
    ],
    [
      "receive failed while assetStatus",
      { receive: failed(receiveError), accountStatus: loaded(used), assetStatus: pending },
    ],
    [
      "accountStatus failed while receive",
      { receive: pending, accountStatus: failed(accountStatusError), assetStatus: noGate },
    ],
    [
      "receive failed while the stored accountStatus",
      { receive: failed(receiveError), accountStatus: refreshing(used), assetStatus: noGate },
    ],
    [
      "receive failed behind an activation gate while the stored assetStatus",
      {
        receive: failed(receiveError),
        accountStatus: loaded(used),
        assetStatus: refreshing(toActivate),
      },
    ],
  ])("should load when %s is still read", (_case, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "loading" });
  });

  it("should ask to activate the token behind an activation gate", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountStatus: loaded(used),
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it("should ask to activate the token while its receive is still read", () => {
    expect(
      toReceiveScreenState({
        receive: pending,
        accountStatus: loaded(used),
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it.each([
    [
      "ready",
      { type: "ready", receive },
      {
        receive: refreshing(receive),
        accountStatus: refreshing(used),
        assetStatus: refreshing(mockAssetStatus()),
      },
    ],
    [
      "activationRequired",
      { type: "activationRequired" },
      {
        receive: refreshing(receive),
        accountStatus: refreshing(used),
        assetStatus: refreshing(toActivate),
      },
    ],
  ])("should stay %s while the stored kinds refresh", (_type, state, reads) => {
    expect(toReceiveScreenState(reads)).toEqual(state);
  });

  it("fails rather than asking to activate when the receive read failed", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountStatus: loaded(used),
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "error", error: receiveError });
  });

  it.each([
    [
      "receive",
      receiveError,
      { receive: failed(receiveError), accountStatus: loaded(used), assetStatus: noGate },
    ],
    [
      "accountStatus",
      accountStatusError,
      { receive: unread, accountStatus: failed(accountStatusError), assetStatus: noGate },
    ],
    [
      "assetStatus",
      assetStatusError,
      {
        receive: loaded(receive),
        accountStatus: loaded(used),
        assetStatus: failed(assetStatusError),
      },
    ],
  ])("fails with its error when the %s read failed with nothing stored", (_kind, error, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "error", error });
  });

  it.each([
    [
      "receive",
      receiveError,
      {
        receive: failed(receiveError),
        accountStatus: failed(accountStatusError),
        assetStatus: failed(assetStatusError),
      },
    ],
    [
      "accountStatus",
      accountStatusError,
      {
        receive: unread,
        accountStatus: failed(accountStatusError),
        assetStatus: failed(assetStatusError),
      },
    ],
  ])("fails with the %s error first when several reads failed", (_kind, error, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "error", error });
  });
});
