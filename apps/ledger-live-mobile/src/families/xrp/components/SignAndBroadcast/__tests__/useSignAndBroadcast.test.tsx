import { DeviceModelId } from "@ledgerhq/types-devices";
import { track, trackPage } from "@shared/analytics";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import {
  XRP_ACCOUNT_WITH_TOKEN,
  XRP_IOU_REMOVAL,
  XRP_IOU_TOKEN_ACCOUNT,
  overrideWithAccounts,
} from "../../../__mocks__/account.mock";
import { makeMockAccountBridge } from "../../../__mocks__/bridge.mock";
import { useSignAndBroadcast } from "../useSignAndBroadcast";

const mockBroadcast = jest.fn();

jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () => {
  return { useBroadcast: () => mockBroadcast };
});

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  return { buildDeviceInitializationInput: jest.fn(async () => ({ appName: "XRP" })) };
});

jest.mock("~/datadog", () => {
  return { broadcastLogger: jest.fn() };
});

const transaction = makeMockAccountBridge().createTransaction(XRP_ACCOUNT_WITH_TOKEN);

const SIGNED_OPERATION = { operation: XRP_IOU_REMOVAL, signature: "sig" };

const ANALYTICS_PROPERTIES = {
  flow: "xrp_token",
  action: "edit",
  currency: XRP_ACCOUNT_WITH_TOKEN.currency.ticker,
  currency_id: XRP_ACCOUNT_WITH_TOKEN.currency.id,
  asset: XRP_IOU_TOKEN_ACCOUNT.token.ticker,
  token_type: XRP_IOU_TOKEN_ACCOUNT.token.tokenType,
};

const onExit = jest.fn();
const onCancel = jest.fn();
const onSuccess = jest.fn();

function renderSignAndBroadcast(
  action: "add" | "edit" | "delete" = "edit",
  withSuccessScreen = false,
) {
  return renderHook(
    () => {
      return useSignAndBroadcast({
        transaction,
        onCancel,
        onExit,
        action,
        onSuccess: withSuccessScreen ? onSuccess : undefined,
        account: XRP_ACCOUNT_WITH_TOKEN,
        token: XRP_IOU_TOKEN_ACCOUNT.token,
        initialStep: "confirm",
      });
    },
    { overrideInitialState: overrideWithAccounts(XRP_ACCOUNT_WITH_TOKEN) },
  );
}

async function startSigning(result: ReturnType<typeof renderSignAndBroadcast>["result"]) {
  act(() => result.current.onSign());
  await waitFor(() => expect(result.current.signing).toBeDefined());
}

function signAndComplete(result: ReturnType<typeof renderSignAndBroadcast>["result"]) {
  act(() => {
    result.current.signing?.intent.onResult?.(SIGNED_OPERATION);
    result.current.onIntentJobComplete();
  });
}

describe("useSignAndBroadcast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBroadcast.mockResolvedValue(XRP_IOU_REMOVAL);
  });

  it("starts on the step it is given, as an info step", () => {
    const { result } = renderSignAndBroadcast();

    expect(result.current.infoStep).toBe("confirm");
    expect(result.current.isInfoSheetOpen).toBe(true);
    expect(result.current.signing).toBeUndefined();
  });

  it("builds one intent when it is asked to sign twice", async () => {
    const { result } = renderSignAndBroadcast();

    await startSigning(result);
    act(() => result.current.onSign());

    expect(result.current.isSigning).toBe(true);
    expect(result.current.isInfoSheetOpen).toBe(false);
    expect(buildDeviceInitializationInput).toHaveBeenCalledTimes(1);
  });

  it("broadcasts the signed operation and shows success", async () => {
    const { result } = renderSignAndBroadcast();
    await startSigning(result);

    signAndComplete(result);

    expect(result.current.isBroadcasting).toBe(true);
    expect(result.current.signing).toBeUndefined();
    await waitFor(() => expect(result.current.infoStep).toBe("success"));
    expect(mockBroadcast).toHaveBeenCalledTimes(1);
    expect(mockBroadcast).toHaveBeenCalledWith(SIGNED_OPERATION);
  });

  it("hands the broadcast operation to onSuccess and closes the sheet instead of showing success", async () => {
    const { result } = renderSignAndBroadcast("add", true);
    await startSigning(result);

    signAndComplete(result);

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(XRP_IOU_REMOVAL));
    expect(result.current.infoStep).toBe("broadcasting");
    expect(result.current.isInfoSheetOpen).toBe(false);

    act(() => result.current.onInfoSheetHidden());

    expect(onExit).toHaveBeenCalledWith(undefined);
  });

  it("shows the broadcast failure as signed", async () => {
    mockBroadcast.mockRejectedValue(new Error("Network down"));
    const { result } = renderSignAndBroadcast();
    await startSigning(result);

    signAndComplete(result);

    await waitFor(() => expect(result.current.infoStep).toBe("error"));
    expect(result.current.isSigned).toBe(true);
    expect(result.current.signError).toBeInstanceOf(Error);
  });

  it("forgets the signed intent after a failed broadcast, so Try again does not reuse it", async () => {
    mockBroadcast.mockRejectedValue(new Error("Network down"));
    const { result } = renderSignAndBroadcast();
    await startSigning(result);
    signAndComplete(result);
    await waitFor(() => expect(result.current.infoStep).toBe("error"));

    act(() => result.current.onSign());

    expect(result.current.isSigning).toBe(true);
    expect(result.current.signing).toBeUndefined();
    await waitFor(() => expect(result.current.signing).toBeDefined());
  });

  it("shows a failure to prepare the device as not signed", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValueOnce(new Error("No device"));
    const { result } = renderSignAndBroadcast();

    act(() => result.current.onSign());

    await waitFor(() => expect(result.current.infoStep).toBe("error"));
    expect(result.current.isSigned).toBe(false);
    expect(result.current.signing).toBeUndefined();
  });

  it("goes back to idle and tells the owner when the device step is cancelled", async () => {
    const { result } = renderSignAndBroadcast();
    await startSigning(result);

    act(() => result.current.onUserCancel());

    expect(result.current.isSigning).toBe(false);
    expect(result.current.isInfoSheetOpen).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("ignores a cancel once the operation is signed", async () => {
    const { result } = renderSignAndBroadcast();
    await startSigning(result);
    signAndComplete(result);

    act(() => result.current.onUserCancel());

    expect(onCancel).not.toHaveBeenCalled();
    await waitFor(() => expect(result.current.infoStep).toBe("success"));
  });

  it("hands the broadcast operation to the owner once the closed sheet is hidden", async () => {
    const { result } = renderSignAndBroadcast();
    await startSigning(result);
    signAndComplete(result);
    await waitFor(() => expect(result.current.infoStep).toBe("success"));

    act(() => result.current.onInfoSheetClose());
    expect(onExit).not.toHaveBeenCalled();
    act(() => result.current.onInfoSheetHidden());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith(XRP_IOU_REMOVAL);
  });

  it("hands the broadcast operation to the owner only once", async () => {
    const { result } = renderSignAndBroadcast();
    await startSigning(result);
    signAndComplete(result);
    await waitFor(() => expect(result.current.infoStep).toBe("success"));
    act(() => result.current.onClose());
    act(() => result.current.onInfoSheetHidden());

    act(() => result.current.onInfoSheetHidden());

    expect(onExit).toHaveBeenCalledTimes(2);
    expect(onExit).toHaveBeenLastCalledWith(undefined);
  });

  it("tells the owner of a close without an operation", () => {
    const { result } = renderSignAndBroadcast();

    act(() => result.current.onClose());
    act(() => result.current.onInfoSheetHidden());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith(undefined);
  });

  it.each(["add", "edit", "delete"] as const)(
    "tracks a signing error with the %s action and the token",
    action => {
      const { result } = renderSignAndBroadcast(action);

      act(() => {
        result.current.onIntentJobStateChanged({
          type: "error",
          error: new Error("Device busy"),
          retry: jest.fn(),
        });
      });

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("error_displayed", {
        ...ANALYTICS_PROPERTIES,
        action,
        step: "SIGNATURE",
        message_id: "Error",
        message_type: "error",
      });
    },
  );

  it("tracks a failure to prepare the device as a signing error", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValueOnce(new Error("No device"));
    const { result } = renderSignAndBroadcast();

    act(() => result.current.onSign());

    await waitFor(() => expect(result.current.infoStep).toBe("error"));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("error_displayed", {
      ...ANALYTICS_PROPERTIES,
      step: "SIGNATURE",
      message_id: "Error",
      message_type: "error",
    });
  });

  it("tracks the same signing error once across retries", () => {
    const { result } = renderSignAndBroadcast();
    const jobState = { type: "error", error: new Error("Device busy"), retry: jest.fn() } as const;

    act(() => result.current.onIntentJobStateChanged(jobState));
    act(() => result.current.onIntentJobStateChanged(jobState));

    expect(track).toHaveBeenCalledTimes(1);
  });

  it("tracks the device review when the device shows the transaction", () => {
    const { result } = renderSignAndBroadcast();

    act(() => {
      result.current.onIntentJobStateChanged({
        type: "device-signature-requested",
        deviceModelId: DeviceModelId.nanoX,
      });
    });

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith({
      category: "XRP token - step device review",
      props: ANALYTICS_PROPERTIES,
    });
  });

  it("tracks a rejection on the device", () => {
    const { result } = renderSignAndBroadcast();

    act(() => result.current.onIntentJobStateChanged({ type: "cancelled", retry: jest.fn() }));

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith({
      category: "XRP token - action rejected",
      props: ANALYTICS_PROPERTIES,
    });
    expect(track).not.toHaveBeenCalled();
  });

  it("tracks nothing while the transaction is prepared, before the device shows it", () => {
    const { result } = renderSignAndBroadcast();

    act(() => {
      result.current.onIntentJobStateChanged({
        type: "pending",
        deviceModelId: DeviceModelId.nanoX,
      });
    });

    expect(trackPage).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("tracks the confirmation on the device when the signature then fails to combine", () => {
    const { result } = renderSignAndBroadcast();

    act(() => {
      result.current.onIntentJobStateChanged({
        type: "device-signature-granted",
        deviceModelId: DeviceModelId.nanoX,
      });
    });
    act(() => {
      result.current.onIntentJobStateChanged({
        type: "error",
        error: new Error("Combine failed"),
        retry: jest.fn(),
      });
    });

    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenNthCalledWith(1, "button_clicked", {
      ...ANALYTICS_PROPERTIES,
      button: "confirm on device",
      page: "step signature",
    });
    expect(track).toHaveBeenNthCalledWith(2, "error_displayed", {
      ...ANALYTICS_PROPERTIES,
      step: "SIGNATURE",
      message_id: "Error",
      message_type: "error",
    });
  });

  it.each([
    ["add", "token_added"],
    ["edit", "token_edited"],
    ["delete", "token_removed"],
  ] as const)("tracks a broadcast %s as %s", async (action, event) => {
    const { result } = renderSignAndBroadcast(action);
    await startSigning(result);

    signAndComplete(result);

    await waitFor(() => expect(result.current.infoStep).toBe("success"));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(event, {
      ...ANALYTICS_PROPERTIES,
      action,
      page: "step success",
    });
  });

  it("tracks a broadcast failure with the name of the shown error", async () => {
    mockBroadcast.mockRejectedValue({ name: "LedgerAPIError", message: "Network down" });
    const { result } = renderSignAndBroadcast();
    await startSigning(result);

    signAndComplete(result);

    await waitFor(() => expect(result.current.infoStep).toBe("error"));
    expect(result.current.signError?.name).toBe("LedgerAPIError");
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("error_displayed", {
      ...ANALYTICS_PROPERTIES,
      step: "BROADCAST",
      message_id: "LedgerAPIError",
      message_type: "error",
    });
  });
});
