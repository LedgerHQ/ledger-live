import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { mockAccountGate, mockAssetGate } from "@domain/entity-account-gate/schema.mock";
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
const used = mockAccountGate();
const onboarding = mockAccountGate({ gate: { type: "onboarding" } });
const toActivate = mockAssetGate({ gate: { type: "activation" } });
const noGate = loaded(mockAssetGate());
const receiveError = { name: "Error", message: "no address yet" };
const accountGateError = { name: "Error", message: "gate down" };
const assetGateError = { name: "Error", message: "asset down" };

describe("toReceiveScreenState", () => {
  it("should be ready once every kind is read and the asset has no gate", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountGate: loaded(used),
        assetGate: noGate,
      }),
    ).toEqual({ type: "ready", receive });
  });

  it("should load before any read is requested", () => {
    expect(
      toReceiveScreenState({ receive: unread, accountGate: unread, assetGate: unread }),
    ).toEqual({ type: "loading" });
  });

  it.each([
    ["receive", { receive: pending, accountGate: loaded(used), assetGate: noGate }],
    ["accountGate", { receive: loaded(receive), accountGate: pending, assetGate: noGate }],
    ["assetGate", { receive: loaded(receive), accountGate: loaded(used), assetGate: pending }],
  ])("should load while %s has no answer yet", (_kind, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "loading" });
  });

  it("should ask to onboard the account, even when its receive read failed", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountGate: loaded(onboarding),
        assetGate: noGate,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it("should ask to onboard the account while the asset gate is still read", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountGate: loaded(onboarding),
        assetGate: pending,
      }),
    ).toEqual({ type: "onboardingRequired" });
  });

  it.each([
    [
      "receive failed while accountGate",
      { receive: failed(receiveError), accountGate: pending, assetGate: noGate },
    ],
    [
      "receive failed while assetGate",
      { receive: failed(receiveError), accountGate: loaded(used), assetGate: pending },
    ],
    [
      "accountGate failed while receive",
      { receive: pending, accountGate: failed(accountGateError), assetGate: noGate },
    ],
    [
      "receive failed while the stored accountGate",
      { receive: failed(receiveError), accountGate: refreshing(used), assetGate: noGate },
    ],
    [
      "receive failed behind an activation gate while the stored assetGate",
      {
        receive: failed(receiveError),
        accountGate: loaded(used),
        assetGate: refreshing(toActivate),
      },
    ],
  ])("should load when %s is still read", (_case, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "loading" });
  });

  it("should ask to activate the token behind an activation gate", () => {
    expect(
      toReceiveScreenState({
        receive: loaded(receive),
        accountGate: loaded(used),
        assetGate: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it("should ask to activate the token while its receive is still read", () => {
    expect(
      toReceiveScreenState({
        receive: pending,
        accountGate: loaded(used),
        assetGate: loaded(toActivate),
      }),
    ).toEqual({ type: "activationRequired" });
  });

  it.each([
    [
      "ready",
      { type: "ready", receive },
      {
        receive: refreshing(receive),
        accountGate: refreshing(used),
        assetGate: refreshing(mockAssetGate()),
      },
    ],
    [
      "activationRequired",
      { type: "activationRequired" },
      {
        receive: refreshing(receive),
        accountGate: refreshing(used),
        assetGate: refreshing(toActivate),
      },
    ],
  ])("should stay %s while the stored kinds refresh", (_type, state, reads) => {
    expect(toReceiveScreenState(reads)).toEqual(state);
  });

  it("fails rather than asking to activate when the receive read failed", () => {
    expect(
      toReceiveScreenState({
        receive: failed(receiveError),
        accountGate: loaded(used),
        assetGate: loaded(toActivate),
      }),
    ).toEqual({ type: "error", error: receiveError });
  });

  it.each([
    [
      "receive",
      receiveError,
      { receive: failed(receiveError), accountGate: loaded(used), assetGate: noGate },
    ],
    [
      "accountGate",
      accountGateError,
      { receive: loaded(receive), accountGate: failed(accountGateError), assetGate: noGate },
    ],
    [
      "assetGate",
      assetGateError,
      {
        receive: loaded(receive),
        accountGate: loaded(used),
        assetGate: failed(assetGateError),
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
        assetGate: failed(assetGateError),
      },
    ],
    [
      "accountGate",
      accountGateError,
      {
        receive: unread,
        accountGate: failed(accountGateError),
        assetGate: failed(assetGateError),
      },
    ],
  ])("fails with the %s error first when several reads failed", (_kind, error, reads) => {
    expect(toReceiveScreenState(reads)).toEqual({ type: "error", error });
  });
});
