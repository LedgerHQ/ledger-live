import React from "react";
import type { AppResult } from "@ledgerhq/live-common/hw/actions/app";
import type { Result as ManagerResult } from "@ledgerhq/live-common/hw/actions/manager";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { render, screen } from "tests/testSetup";
import ConnectDevice from "./index";

const mockConnectAppAction = { __type: "connectAppAction" };
const mockConnectManagerAction = { __type: "connectManagerAction" };
const mockUseConnectAppAction = jest.fn((_args?: unknown) => mockConnectAppAction);
const mockUseConnectManagerAction = jest.fn(() => mockConnectManagerAction);

jest.mock("~/renderer/hooks/useConnectAppAction", () => ({
  __esModule: true,
  default: (args: unknown) => mockUseConnectAppAction(args),
  useConnectManagerAction: () => mockUseConnectManagerAction(),
}));

type MockDeviceActionProps = {
  action: unknown;
  request: unknown;
  onResult?: (result: unknown) => void;
};

let lastDeviceActionProps: MockDeviceActionProps | undefined;

jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: (props: MockDeviceActionProps) => {
    lastDeviceActionProps = props;
    return <div data-testid="mock-device-action" />;
  },
}));

describe("ConnectDevice modal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastDeviceActionProps = undefined;
    const node = document.createElement("div");
    node.id = "modals";
    document.body.appendChild(node);
  });

  afterEach(() => {
    document.getElementById("modals")?.remove();
  });

  it("should use connectAppAction by default and forward AppResult to onResult", () => {
    const onResult = jest.fn();
    render(
      <ConnectDevice
        appName="Ethereum"
        requireLatestFirmware
        allowPartialDependencies
        allowNonOnboardedDevice
        skipAppInstallIfNotFound
        onResult={onResult}
      />,
      {
        initialState: {
          modals: {
            MODAL_CONNECT_DEVICE: {
              isOpened: true,
              data: { onResult },
            },
          },
        },
      },
    );

    expect(screen.getByTestId("mock-device-action")).toBeVisible();
    expect(mockUseConnectAppAction).toHaveBeenCalledWith({ allowNonOnboardedDevice: true });
    expect(lastDeviceActionProps?.action).toBe(mockConnectAppAction);
    expect(lastDeviceActionProps?.request).toEqual({
      appName: "Ethereum",
      requireLatestFirmware: true,
      allowPartialDependencies: true,
      skipAppInstallIfNotFound: true,
    });

    const appResult = {
      device: { deviceId: "dev-1", modelId: "nanoX" },
      appAndVersion: { name: "Ethereum", version: "1.10.0", flags: Buffer.from([0]) },
    } as unknown as AppResult;

    lastDeviceActionProps?.onResult?.(appResult);

    expect(onResult).toHaveBeenCalledWith(appResult);
  });

  it("should use connectManagerAction when allowManager is true and map ManagerResult to AppResult", () => {
    const onResult = jest.fn();
    render(<ConnectDevice allowManager onResult={onResult} />, {
      initialState: {
        modals: {
          MODAL_CONNECT_DEVICE: {
            isOpened: true,
            data: { onResult },
          },
        },
      },
    });

    expect(screen.getByTestId("mock-device-action")).toBeVisible();
    expect(lastDeviceActionProps?.action).toBe(mockConnectManagerAction);
    expect(lastDeviceActionProps?.request).toEqual({});

    const seFlags = Buffer.from([7]);
    const device = { deviceId: "dev-1", modelId: "nanoX" };
    const managerResult = {
      device,
      deviceInfo: { version: "2.2.3", seFlags } as unknown as DeviceInfo,
      result: null,
    } as unknown as ManagerResult;

    lastDeviceActionProps?.onResult?.(managerResult);

    expect(onResult).toHaveBeenCalledWith({
      device,
      appAndVersion: {
        name: "BOLOS",
        version: "2.2.3",
        flags: seFlags,
      },
    });
  });

  it("should call onCancel when the modal is closed", async () => {
    const onResult = jest.fn();
    const onCancel = jest.fn();
    const { user } = render(<ConnectDevice onResult={onResult} onCancel={onCancel} />, {
      initialState: {
        modals: {
          MODAL_CONNECT_DEVICE: {
            isOpened: true,
            data: { onResult, onCancel },
          },
        },
      },
    });

    await user.click(screen.getByTestId("modal-close-button"));

    expect(onCancel).toHaveBeenCalledWith("Interrupted by user");
  });
});
