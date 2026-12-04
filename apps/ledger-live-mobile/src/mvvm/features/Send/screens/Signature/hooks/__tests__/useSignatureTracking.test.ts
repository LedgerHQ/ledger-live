import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import { renderHook } from "@tests/test-renderer";
import { useSendFlowData } from "../../../../context/SendFlowContext";
import { useSendFlowTracking } from "../../../../context/SendFlowTrackingContext";
import { useSendFlowTrackingProperties } from "../../../../hooks/useSendFlowTrackingProperties";
import { useSignatureTracking } from "../useSignatureTracking";

jest.mock("../../../../context/SendFlowContext");
jest.mock("../../../../context/SendFlowTrackingContext");
jest.mock("../../../../hooks/useSendFlowTrackingProperties");

const account = { id: "account-id" };
const trackMessage = jest.fn();

function renderSignatureTracking() {
  jest.mocked(useSendFlowData).mockReturnValue({
    state: { account: { account, parentAccount: undefined }, transaction: { status: undefined } },
  } as unknown as ReturnType<typeof useSendFlowData>);
  jest.mocked(useSendFlowTracking).mockReturnValue({
    flowSessionId: "session-id",
    trackMessage,
  } as unknown as ReturnType<typeof useSendFlowTracking>);
  jest
    .mocked(useSendFlowTrackingProperties)
    .mockReturnValue({} as ReturnType<typeof useSendFlowTrackingProperties>);

  return renderHook(() => useSignatureTracking()).result.current;
}

describe("useSignatureTracking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("trackSignatureError", () => {
    it.each([
      [
        "a DMK error",
        { _tag: "DeviceDisconnectedWhileSendingError" },
        "DeviceDisconnectedWhileSendingError",
      ],
      [
        "an error with a name",
        Object.assign(new Error("boom"), { name: "LockedDeviceError" }),
        "LockedDeviceError",
      ],
      ["an error without a name", {}, "Error"],
    ])(
      "GIVEN %s, WHEN the signature fails, THEN it should track its name as the message id",
      (_, error, messageId) => {
        // GIVEN
        const { trackSignatureError } = renderSignatureTracking();

        // WHEN
        trackSignatureError(error);

        // THEN
        expect(trackMessage).toHaveBeenCalledWith({
          account,
          parentAccount: undefined,
          step: SEND_FLOW_STEP.SIGNATURE,
          message: { messageId, messageType: "error" },
        });
      },
    );

    it.each(["UserRefusedOnDevice", "TransactionRefusedOnDevice"])(
      "GIVEN a %s error, WHEN the signature fails, THEN it should not track it",
      name => {
        // GIVEN
        const { trackSignatureError } = renderSignatureTracking();

        // WHEN
        trackSignatureError(Object.assign(new Error("refused"), { name }));

        // THEN
        expect(trackMessage).not.toHaveBeenCalled();
      },
    );
  });
});
