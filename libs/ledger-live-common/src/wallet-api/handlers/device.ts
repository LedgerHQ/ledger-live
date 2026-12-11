import semver from "semver";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import type { AppResult } from "../../hw/actions/app";
import { isAppVersionInRange } from "../helpers";
import { promisifyUiHandler } from "./promisifyUiHandler";
import type { HandlerDeps } from "./types";

type DeviceRequestParams = Parameters<WalletHandlers["device.select"]>[0];
type DeviceSessionHandlerDeps = Pick<HandlerDeps, "device" | "tracking" | "manifest">;

function getDeviceMismatchError(
  modelId: NonNullable<AppResult["device"]>["modelId"],
  appAndVersion: AppResult["appAndVersion"],
  { appVersionRange, devices }: Pick<DeviceRequestParams, "appVersionRange" | "devices">,
): Error | undefined {
  if (devices && !devices.includes(modelId)) {
    return new Error("Device not in the devices list");
  }
  if (
    appVersionRange &&
    appAndVersion &&
    !isAppVersionInRange(appAndVersion.version, appVersionRange)
  ) {
    return new Error("App version doesn't satisfy the range");
  }
  return undefined;
}

function toValidatedDeviceId(
  { device: deviceParam, appAndVersion }: AppResult,
  range: Pick<DeviceRequestParams, "appVersionRange" | "devices">,
): string {
  if (!deviceParam) {
    throw new Error("No device");
  }
  const mismatch = getDeviceMismatchError(deviceParam.modelId, appAndVersion, range);
  if (mismatch) {
    throw mismatch;
  }
  return deviceParam.deviceId;
}

export function createDeviceTransportHandler(
  getDeps: () => Pick<HandlerDeps, "uiDeviceTransport" | "device" | "tracking" | "manifest">,
): WalletHandlers["device.transport"] {
  return async ({ appName, appVersionRange, devices }) => {
    const { uiDeviceTransport, device, tracking, manifest } = getDeps();
    if (!uiDeviceTransport) {
      throw new Error("device.transport UI handler not configured");
    }
    if (device.ref.current) {
      throw new Error("Device already opened");
    }
    if (appVersionRange && !semver.validRange(appVersionRange)) {
      throw new Error("Invalid appVersionRange");
    }

    tracking.deviceTransportRequested(manifest);

    let openedTransport = false;
    return promisifyUiHandler<AppResult, string>({
      invokeUi: ({ onSuccess, onCancel }) => uiDeviceTransport({ appName, onSuccess, onCancel }),
      mapResult: result => {
        device.subscribe(toValidatedDeviceId(result, { appVersionRange, devices }));
        openedTransport = true;
        return "1";
      },
      onSuccess: () => tracking.deviceTransportSuccess(manifest),
      onFail: () => {
        if (openedTransport) device.close();
        tracking.deviceTransportFail(manifest);
      },
    });
  };
}

export function createDeviceSelectHandler(
  getDeps: () => Pick<HandlerDeps, "uiDeviceSelect" | "device" | "tracking" | "manifest">,
): WalletHandlers["device.select"] {
  return async ({ appName, appVersionRange, devices }) => {
    const { uiDeviceSelect, device, tracking, manifest } = getDeps();
    if (!uiDeviceSelect) {
      throw new Error("device.select UI handler not configured");
    }
    if (device.ref.current) {
      throw new Error("Device already opened");
    }
    if (appVersionRange && !semver.validRange(appVersionRange)) {
      throw new Error("Invalid appVersionRange");
    }

    tracking.deviceSelectRequested(manifest);

    return promisifyUiHandler<AppResult, string>({
      invokeUi: ({ onSuccess, onCancel }) => uiDeviceSelect({ appName, onSuccess, onCancel }),
      mapResult: result => toValidatedDeviceId(result, { appVersionRange, devices }),
      onSuccess: () => tracking.deviceSelectSuccess(manifest),
      onFail: () => tracking.deviceSelectFail(manifest),
    });
  };
}

export function createDeviceOpenHandler(
  getDeps: () => DeviceSessionHandlerDeps,
): WalletHandlers["device.open"] {
  return params => {
    const { device, tracking, manifest } = getDeps();

    if (device.ref.current) {
      return Promise.reject(new Error("Device already opened"));
    }

    tracking.deviceOpenRequested(manifest);

    device.subscribe(params.deviceId);
    return "1";
  };
}

export function createDeviceExchangeHandler(
  getDeps: () => DeviceSessionHandlerDeps,
): WalletHandlers["device.exchange"] {
  return async params => {
    const { device, tracking, manifest } = getDeps();

    if (!device.ref.current) {
      throw new Error("No device opened");
    }

    tracking.deviceExchangeRequested(manifest);

    try {
      const data = await device.exchange(params);
      tracking.deviceExchangeSuccess(manifest);
      return data;
    } catch (error) {
      tracking.deviceExchangeFail(manifest);
      throw error;
    }
  };
}

export function createDeviceCloseHandler(
  getDeps: () => DeviceSessionHandlerDeps,
): WalletHandlers["device.close"] {
  return ({ transportId }) => {
    const { device, tracking, manifest } = getDeps();

    if (!device.ref.current) {
      return Promise.reject(new Error("No device opened"));
    }

    tracking.deviceCloseRequested(manifest);
    device.close();
    tracking.deviceCloseSuccess(manifest);

    return Promise.resolve(transportId);
  };
}
