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

  it("keeps waiting through an expected disconnect, such as the device switching app", async () => {
    const events = new Subject<{ type: string; expected?: boolean }>();
    mockConnectApp(events);

    const result = firstValueFrom(withDeviceOnLedgerSyncApp("device-id")(job));
    events.next({ type: "disconnected", expected: true });
    events.next({ type: "opened" });

    await expect(result).resolves.toBe("job result");
  });

  it.each([
    ["the device is locked", [{ type: "lockedDevice" }], "The device is locked"],
    [
      "the device disconnects unexpectedly",
      [{ type: "disconnected", expected: false }],
      "The device disconnected",
    ],
    [
      "the app is not installed",
      [{ type: "app-not-installed", appName: TRUSTCHAIN_APP_NAME }],
      "is not installed on the device",
    ],
  ])(
    "rejects without running the job when %s, even if connectApp never completes",
    async (_, sent, message) => {
      const events = new Subject<{ type: string }>();
      mockConnectApp(events);

      const result = firstValueFrom(withDeviceOnLedgerSyncApp("device-id")(job));
      sent.forEach(event => events.next(event));

      await expect(result).rejects.toThrow(message);
      expect(job).not.toHaveBeenCalled();
    },
  );

  it("rejects with a clear error when connectApp completes without opening the app", async () => {
    const events = new Subject<{ type: string }>();
    mockConnectApp(events);

    const result = firstValueFrom(withDeviceOnLedgerSyncApp("device-id")(job));
    events.next({ type: "ask-open-app" });
    events.complete();

    await expect(result).rejects.toThrow(`${TRUSTCHAIN_APP_NAME} was not opened on the device`);
    expect(job).not.toHaveBeenCalled();
  });
});
