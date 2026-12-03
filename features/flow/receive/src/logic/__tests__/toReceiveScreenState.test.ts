import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { mockAccountGateStatus, mockAssetStatus } from "@domain/entity-account-status/schema.mock";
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
const ungated = mockAccountGateStatus();
const onboarding = mockAccountGateStatus({ gate: { type: "onboarding" } });
const toActivate = mockAssetStatus({ gate: { type: "activation" } });
const noGate = loaded(mockAssetStatus());
const receiveError = { name: "Error", message: "no address yet" };
const accountGateError = { name: "Error", message: "status down" };
const assetStatusError = { name: "Error", message: "asset down" };

describe("toReceiveScreenState", () => {
  it("should be ready once every kind is read and the asset has no gate", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountGate: loaded(ungated),
        assetStatus: noGate,
      }),
    ).toEqual({ type: "ready", receive });
  });

  it("should load before any read is requested", () => {
    expect(
      toReceiveScreenState({ receive: unread, accountGate: unread, assetStatus: unread }),
    ).toEqual({ type: "loading" });
  });

  it.each([
    ["receive", { receive: pending, accountGate: loaded(ungated), assetStatus: noGate }],
    ["accountGate", { receive: loaded(receive), accountGate: pending, assetStatus: noGate }],
    [
      "assetStatus",
      { receive: loaded(receive), accountGate: loaded(ungated), assetStatus: pending },
    ],
  ])("should load while %s has no answer yet", (_kind, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "loading" });
  });

  it("should ask to onboard the account, even when its receive read failed", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountGate: loaded(onboarding),
        assetStatus: noGate,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it("should ask to onboard the account while the asset status is still read", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountGate: loaded(onboarding),
        assetStatus: pending,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it.each([
    [
      "receive failed while accountGate",
      { receive: failed(receiveError), accountGate: pending, assetStatus: noGate },
    ],
    [
      "receive failed while assetStatus",
      { receive: failed(receiveError), accountGate: loaded(ungated), assetStatus: pending },
    ],
    [
      "accountGate failed while receive",
      { receive: pending, accountGate: failed(accountGateError), assetStatus: noGate },
    ],
    [
      "receive failed while the stored accountGate",
      { receive: failed(receiveError), accountGate: refreshing(ungated), assetStatus: noGate },
    ],
    [
      "receive failed behind an activation gate while the stored assetStatus",
      {
        receive: failed(receiveError),
        accountGate: loaded(ungated),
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
        accountGate: loaded(ungated),
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it("should ask to activate the token while its receive is still read", () => {
    expect(
      toReceiveScreenState({
        receive: pending,
        accountGate: loaded(ungated),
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
        accountGate: refreshing(ungated),
        assetStatus: refreshing(mockAssetStatus()),
      },
    ],
    [
      "activationRequired",
      { type: "activationRequired" },
      {
        receive: refreshing(receive),
        accountGate: refreshing(ungated),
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
        accountGate: loaded(ungated),
        assetStatus: loaded(toActivate),
      }),
    ).toEqual({ type: "error", error: receiveError });
  });

  it.each([
    [
      "receive",
      receiveError,
      { receive: failed(receiveError), accountGate: loaded(ungated), assetStatus: noGate },
    ],
    [
      "accountGate",
      accountGateError,
      { receive: loaded(receive), accountGate: failed(accountGateError), assetStatus: noGate },
    ],
    [
      "assetStatus",
      assetStatusError,
      {
        receive: loaded(receive),
        accountGate: loaded(ungated),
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
        accountGate: failed(accountGateError),
        assetStatus: failed(assetStatusError),
      },
    ],
    [
      "accountGate",
      accountGateError,
      {
        receive: unread,
        accountGate: failed(accountGateError),
        assetStatus: failed(assetStatusError),
      },
    ],
  ])("fails with the %s error first when several reads failed", (_kind, error, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "error", error });
  });
});
