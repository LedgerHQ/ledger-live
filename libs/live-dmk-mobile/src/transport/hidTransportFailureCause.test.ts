import { HidTransportSendApduUnknownError } from "@ledgerhq/device-transport-kit-react-native-hid";
import { FinalStateType, getEnsureAppReadyFailure } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";

const usbDevice = { modelId: DeviceModelId.nanoSP, transport: "usb" } as const;

describe("getEnsureAppReadyFailure with the RN HID transport errors", () => {
  it("GIVEN an APDU that fails with a native reason, WHEN getting its failure, THEN it should report the reason as subErrorCause", () => {
    // GIVEN
    const error = new HidTransportSendApduUnknownError("DeviceBusy");

    // WHEN
    const failure = getEnsureAppReadyFailure({ type: FinalStateType.Error, error }, usbDevice);

    // THEN
    expect(failure).toMatchObject({
      subError: "HidTransportSendApduUnknownError",
      subErrorCause: "DeviceBusy",
    });
  });
});
