import { firstValueFrom, of, Subject, throwError } from "rxjs";
import connectApp from "@ledgerhq/live-common/hw/connectApp";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { TRUSTCHAIN_APP_NAME } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { withDeviceOnLedgerSyncApp } from "./withDeviceOnLedgerSyncApp";

jest.mock("@ledgerhq/live-common/hw/connectApp");
jest.mock("@ledgerhq/live-common/hw/deviceAccess");
jest.mock("@ledgerhq/hw-ledger-key-ring-protocol", () => ({ TRUSTCHAIN_APP_NAME: "Ledger Sync" }));

const connectAppMock = jest.mocked(connectApp);
const withDeviceMock = jest.mocked(withDevice);

function mockConnectApp(events: Subject<{ type: string }>) {
  const run = jest.fn(() => events);
  connectAppMock.mockReturnValue(run as unknown as ReturnType<typeof connectApp>);
  return run;
}

describe("withDeviceOnLedgerSyncApp", () => {
  const job = jest.fn(() => of("job result"));
  let withDeviceJob: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    withDeviceJob = jest.fn((fn: typeof job) => fn());
    withDeviceMock.mockReturnValue(withDeviceJob as unknown as ReturnType<typeof withDevice>);
  });

  it("opens the Ledger Sync app on the device, then runs the job", async () => {
    const events = new Subject<{ type: string }>();
    const run = mockConnectApp(events);

    const result = firstValueFrom(withDeviceOnLedgerSyncApp("device-id")(job));
    events.next({ type: "ask-open-app" });
    expect(job).not.toHaveBeenCalled();

    events.next({ type: "opened" });

    await expect(result).resolves.toBe("job result");
    expect(run).toHaveBeenCalledWith({
      deviceId: "device-id",
      deviceName: null,
      request: { appName: TRUSTCHAIN_APP_NAME, allowPartialDependencies: false },
    });
    expect(withDeviceMock).toHaveBeenCalledWith("device-id", undefined);
  });

  it("does not run the job when the app cannot be opened", async () => {
    const run = jest.fn(() => throwError(() => new Error("cannot open app")));
    connectAppMock.mockReturnValue(run as unknown as ReturnType<typeof connectApp>);

    await expect(firstValueFrom(withDeviceOnLedgerSyncApp("device-id")(job))).rejects.toThrow(
      "cannot open app",
    );
    expect(job).not.toHaveBeenCalled();
  });
});
