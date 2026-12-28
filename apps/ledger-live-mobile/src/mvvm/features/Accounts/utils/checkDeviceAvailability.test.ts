import { listMockServerDevices } from "@features/platform-device-mock-server";
import { mockserverIdentifier, rnBleTransportIdentifier } from "@ledgerhq/live-dmk-mobile";
import type { State } from "~/reducers/types";
import { checkDeviceAvailability } from "./checkDeviceAvailability";

jest.mock("@features/platform-device-mock-server", () => ({
  ...jest.requireActual("@features/platform-device-mock-server"),
  listMockServerDevices: jest.fn(),
}));

const listDevices = jest.mocked(listMockServerDevices);

const mockServer = { enabled: true, url: "https://mock-server.test", token: "session-token" };

const withoutMockServer = { mockServer: { enabled: false, url: "", token: "" } };

const stateWith = (transports: string[], settings: object = withoutMockServer) =>
  ({
    knownDevices: { knownDevices: transports.map(transport => ({ id: "device-id", transport })) },
    settings,
  }) as unknown as State;

const check = (state: State) =>
  new Promise<boolean>(resolve => checkDeviceAvailability(state, resolve));

describe("checkDeviceAvailability", () => {
  beforeEach(() => listDevices.mockReset());

  it("finds a saved device without the mock server", async () => {
    await expect(check(stateWith([rnBleTransportIdentifier]))).resolves.toBe(true);
    await expect(check(stateWith([]))).resolves.toBe(false);
  });

  it("finds a saved mock device that the mock server still has", async () => {
    listDevices.mockResolvedValue([{ id: "device-id" }] as never);

    await expect(check(stateWith([mockserverIdentifier], { mockServer }))).resolves.toBe(true);
  });

  it("ignores a saved mock device that the mock server no longer has", async () => {
    listDevices.mockResolvedValue([]);

    await expect(check(stateWith([mockserverIdentifier], { mockServer }))).resolves.toBe(false);
  });

  it("finds no device when the mock server session has ended", async () => {
    listDevices.mockRejectedValue(new Error("Invalid or expired session"));

    await expect(check(stateWith([mockserverIdentifier], { mockServer }))).resolves.toBe(false);
  });

  it("ignores a physical device while the mock server is on", async () => {
    await expect(check(stateWith([rnBleTransportIdentifier], { mockServer }))).resolves.toBe(false);
  });
});
