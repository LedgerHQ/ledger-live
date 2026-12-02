import type { AccountLike, AnyMessage } from "@ledgerhq/types-live";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import { liveBlindSigningReporter } from "@ledgerhq/live-dmk-shared";
import { createMessageSignHandler } from "../messageSign";
import * as signMessage from "../../logic/signMessage";
import * as converters from "../../converters";
import { BridgeSessionClosed } from "../../../errors";
import { createFixtureAccount } from "../../logic/__tests__/testHelpers";
import { makeHandlerDeps, getDepsFrom } from "./testHelpers";

jest.mock("../../logic/signMessage");

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
}));

jest.mock("../../../hw/signMessage/index", () => ({
  ...jest.requireActual("../../../hw/signMessage/index"),
  prepareMessageToSign: jest.fn(async (_account: unknown, message: string) => ({ message })),
}));

const mockedSignMessageLogic = jest.mocked(signMessage.signMessageLogic);

const account = { id: "js:2:ethereum:0x012:" } as AccountLike;
const anyMessage = { message: "hello" } as unknown as AnyMessage;

const baseParams = {
  accountId: "id",
  message: Buffer.from("hello"),
  options: undefined,
} as unknown as Parameters<ReturnType<typeof createMessageSignHandler>>[0];

beforeEach(() => {
  mockedSignMessageLogic.mockReset();
});

describe("createMessageSignHandler", () => {
  it("throws when the UI handler is not configured", () => {
    const deps = makeHandlerDeps({ uiMessageSign: undefined });
    const handler = createMessageSignHandler(getDepsFrom(deps));

    expect(() => handler(baseParams)).toThrow("message.sign UI handler not configured");
  });

  it("maps a 0x-prefixed signature to a hex Buffer and tracks success", async () => {
    const uiMessageSign = jest.fn().mockImplementation(({ onSuccess }) => {
      onSuccess("0xdeadbeef");
    });
    const deps = makeHandlerDeps({ uiMessageSign });
    mockedSignMessageLogic.mockImplementation((_ctx, _accountId, _message, uiNavigation) =>
      uiNavigation(account, anyMessage),
    );

    const handler = createMessageSignHandler(getDepsFrom(deps));
    const result = await handler(baseParams);

    expect(result).toEqual(Buffer.from("deadbeef", "hex"));
    expect(deps.tracking.signMessageSuccess).toHaveBeenCalledTimes(1);
    expect(deps.tracking.signMessageFail).not.toHaveBeenCalled();
  });

  it("maps a non-0x signature to a utf8 Buffer", async () => {
    const uiMessageSign = jest.fn().mockImplementation(({ onSuccess }) => {
      onSuccess("plain");
    });
    const deps = makeHandlerDeps({ uiMessageSign });
    mockedSignMessageLogic.mockImplementation((_ctx, _accountId, _message, uiNavigation) =>
      uiNavigation(account, anyMessage),
    );

    const handler = createMessageSignHandler(getDepsFrom(deps));
    const result = await handler(baseParams);

    expect(result).toEqual(Buffer.from("plain"));
  });

  it("rejects with the error and tracks failure on the UI error callback", async () => {
    const error = new Error("boom");
    const uiMessageSign = jest.fn().mockImplementation(({ onError }) => {
      onError(error);
    });
    const deps = makeHandlerDeps({ uiMessageSign });
    mockedSignMessageLogic.mockImplementation((_ctx, _accountId, _message, uiNavigation) =>
      uiNavigation(account, anyMessage),
    );

    const handler = createMessageSignHandler(getDepsFrom(deps));

    await expect(handler(baseParams)).rejects.toBe(error);
    expect(deps.tracking.signMessageFail).toHaveBeenCalledTimes(1);
    expect(deps.tracking.signMessageSuccess).not.toHaveBeenCalled();
  });

  it("rejects with UserRefusedOnDevice and tracks failure on the UI cancel callback", async () => {
    const uiMessageSign = jest.fn().mockImplementation(({ onCancel }) => {
      onCancel();
    });
    const deps = makeHandlerDeps({ uiMessageSign });
    mockedSignMessageLogic.mockImplementation((_ctx, _accountId, _message, uiNavigation) =>
      uiNavigation(account, anyMessage),
    );

    const handler = createMessageSignHandler(getDepsFrom(deps));

    await expect(handler(baseParams)).rejects.toBeInstanceOf(UserRefusedOnDevice);
    expect(deps.tracking.signMessageFail).toHaveBeenCalledTimes(1);
  });
});

describe("createMessageSignHandler request group", () => {
  it.each([
    [{ requestGroupId: "wc-topic" }, "wc-topic"],
    [undefined, undefined],
  ])("hands the requestGroupId of meta %p to the message.sign UI flow", async (meta, expected) => {
    const uiMessageSign = jest.fn();
    const deps = makeHandlerDeps({ uiMessageSign });
    mockedSignMessageLogic.mockImplementation((_ctx, _accountId, _message, uiNavigation) =>
      uiNavigation(account, anyMessage),
    );
    const handler = createMessageSignHandler(getDepsFrom(deps));

    void Promise.resolve(handler({ ...baseParams, meta } as never)).catch(() => {});

    expect(uiMessageSign).toHaveBeenCalledTimes(1);
    expect(uiMessageSign.mock.calls[0][0].requestGroupId).toBe(expected);
  });
});

describe("createMessageSignHandler signing flow of a closed bridge session", () => {
  afterEach(() => {
    liveBlindSigningReporter.setContext({ liveAppContext: null });
  });

  it("rejects a signing flow left open and restores the signing attribution", async () => {
    const fixtureAccount = createFixtureAccount("01");
    jest.mocked(converters.getAccountIdFromWalletAccountId).mockReturnValue(fixtureAccount.id);
    mockedSignMessageLogic.mockImplementation(
      jest.requireActual("../../logic/signMessage").signMessageLogic,
    );
    const uiMessageSign = jest.fn();
    const deps = makeHandlerDeps({ uiMessageSign, accounts: [fixtureAccount] });
    const handler = createMessageSignHandler(getDepsFrom(deps));

    const request = handler({ ...baseParams, accountId: "wallet-account-id" });
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(uiMessageSign).toHaveBeenCalledTimes(1);
    expect(liveBlindSigningReporter.getContext().liveAppContext).toBe(deps.manifest.id);

    deps.bridgeSession.close();

    await expect(request).rejects.toBeInstanceOf(BridgeSessionClosed);
    expect(liveBlindSigningReporter.getContext().liveAppContext).toBeNull();
  });
});
