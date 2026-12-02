import { act, renderHook, waitFor } from "tests/testSetup";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { track, trackPage } from "@shared/analytics";
import { XRP_ACCOUNT } from "../../__mocks__/account.mock";
import { xrpIouToken } from "../../__mocks__/currency.mock";
import { mockBroadcast, signedOperation } from "../../__mocks__/signing.mock";
import { makeStatus, optIn } from "../../__mocks__/transaction.mock";
import { useSignatureSteps } from "./useSignatureSteps";

jest.mock("@ledgerhq/live-common/hooks/useBroadcast", () =>
  require("../../__mocks__/signing.mock"),
);
jest.mock("LLD/components/DeviceIntentExecutor", () => require("../../__mocks__/signing.mock"));

const analyticsProperties = {
  flow: "xrp_token",
  action: "edit",
  currency: XRP_ACCOUNT.currency.ticker,
  currency_id: XRP_ACCOUNT.currency.id,
  asset: xrpIouToken.ticker,
  token_type: xrpIouToken.tokenType,
};
const status = makeStatus();

function renderSignatureSteps(action: "add" | "edit" | "delete" = "edit") {
  return renderHook(() =>
    useSignatureSteps({
      action,
      account: XRP_ACCOUNT,
      token: xrpIouToken,
      transaction: optIn,
      status,
    }),
  );
}

async function signAndBroadcast(result: ReturnType<typeof renderSignatureSteps>["result"]) {
  act(() => result.current.onStart());
  await waitFor(() => expect(result.current.executorInput).toBeDefined());
  act(() => {
    result.current.executorInput?.intent.onResult?.(signedOperation);
    result.current.onIntentJobComplete();
  });
}

describe("useSignatureSteps tracking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockBroadcast.mockResolvedValue(signedOperation.operation);
  });

  it("tracks the device review when the signature job starts", () => {
    const { result } = renderSignatureSteps();

    act(() => {
      result.current.onIntentJobStateChanged({
        type: "pending",
        deviceModelId: DeviceModelId.nanoX,
      });
    });

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith({
      category: "XRP token - step device review",
      props: analyticsProperties,
    });
  });

  it("tracks a rejection on the device", () => {
    const { result } = renderSignatureSteps();

    act(() => result.current.onIntentJobStateChanged({ type: "cancelled", retry: jest.fn() }));

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith({
      category: "XRP token - action rejected",
      props: analyticsProperties,
    });
    expect(track).not.toHaveBeenCalled();
  });

  it.each(["add", "edit", "delete"] as const)(
    "tracks a signing error with the %s action and the token",
    action => {
      const { result } = renderSignatureSteps(action);

      act(() => {
        result.current.onIntentJobStateChanged({
          type: "error",
          error: new Error("Device busy"),
          retry: jest.fn(),
        });
      });

      expect(track).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("error_displayed", {
        ...analyticsProperties,
        action,
        step: "SIGNATURE",
        message_id: "Error",
        message_type: "error",
      });
    },
  );

  it("tracks the same signing error once across retries", () => {
    const { result } = renderSignatureSteps();
    const jobState = { type: "error", error: new Error("Device busy"), retry: jest.fn() } as const;

    act(() => result.current.onIntentJobStateChanged(jobState));
    act(() => result.current.onIntentJobStateChanged(jobState));

    expect(track).toHaveBeenCalledTimes(1);
  });

  it("tracks the confirmation on the device", () => {
    const { result } = renderSignatureSteps();

    act(() => result.current.onIntentJobStateChanged({ type: "signed", signedOperation }));

    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      ...analyticsProperties,
      button: "confirm on device",
      page: "step signature",
    });
  });

  it.each([
    ["add", "trustline_added"],
    ["edit", "trustline_limit_edited"],
    ["delete", "trustline_removed"],
  ] as const)("tracks a broadcast %s as %s", async (action, event) => {
    const { result } = renderSignatureSteps(action);

    await signAndBroadcast(result);

    await waitFor(() => expect(result.current.phase).toBe("success"));
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(event, {
      ...analyticsProperties,
      action,
      page: "step success",
    });
  });

  it("tracks a broadcast failure with the name of the shown error", async () => {
    mockBroadcast.mockRejectedValue({ name: "LedgerAPIError", message: "Network down" });
    const { result } = renderSignatureSteps();

    await signAndBroadcast(result);

    await waitFor(() => expect(result.current.phase).toBe("error"));
    expect(result.current.failure?.error.name).toBe("LedgerAPIError");
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("error_displayed", {
      ...analyticsProperties,
      step: "BROADCAST",
      message_id: "LedgerAPIError",
      message_type: "error",
    });
  });
});
