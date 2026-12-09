import semver from "semver";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import type { AppResult } from "../../hw/actions/app";
import { isAppVersionInRange } from "../helpers";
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

export function createDeviceTransportHandler(
  getDeps: () => Pick<HandlerDeps, "uiDeviceTransport" | "device" | "tracking" | "manifest">,
): WalletHandlers["device.transport"] {
  return ({ appName, appVersionRange, devices }) =>
    new Promise((resolve, reject) => {
      const { uiDeviceTransport, device, tracking, manifest } = getDeps();
      if (!uiDeviceTransport) {
        reject(new Error("device.transport UI handler not configured"));
        return;
      }

      if (device.ref.current) {
        return reject(new Error("Device already opened"));
      }
      if (appVersionRange && !semver.validRange(appVersionRange)) {
        return reject(new Error("Invalid appVersionRange"));
      }

      tracking.deviceTransportRequested(manifest);

      let done = false;
      return uiDeviceTransport({
        appName,
        devices,
        canStart: () => {
          if (!device.ref.current) return true;
          if (!done) {
            done = true;
            tracking.deviceTransportFail(manifest);
            reject(new Error("Device already opened"));
          }
          return false;
        },
        onSuccess: ({ device: deviceParam, appAndVersion }) => {
          if (done) return;
          done = true;

          if (!deviceParam) {
            tracking.deviceTransportFail(manifest);
            reject(new Error("No device"));
            return;
          }
          const mismatch = getDeviceMismatchError(deviceParam.modelId, appAndVersion, {
            appVersionRange,
            devices,
          });
          if (mismatch) {
            tracking.deviceTransportFail(manifest);
            reject(mismatch);
            return;
          }
          if (device.ref.current) {
            tracking.deviceTransportFail(manifest);
            reject(new Error("Device already opened"));
            return;
          }
          tracking.deviceTransportSuccess(manifest);
          device.subscribe(deviceParam.deviceId);
          resolve("1");
        },
        onCancel: () => {
          if (done) return;
          done = true;
          tracking.deviceTransportFail(manifest);
          reject(new Error("User cancelled"));
        },
      });
    });
}

export function createDeviceSelectHandler(
  getDeps: () => Pick<HandlerDeps, "uiDeviceSelect" | "device" | "tracking" | "manifest">,
): WalletHandlers["device.select"] {
  return ({ appName, appVersionRange, devices }) =>
    new Promise((resolve, reject) => {
      const { uiDeviceSelect, device, tracking, manifest } = getDeps();
      if (!uiDeviceSelect) {
        reject(new Error("device.select UI handler not configured"));
        return;
      }

      if (device.ref.current) {
        return reject(new Error("Device already opened"));
      }
      if (appVersionRange && !semver.validRange(appVersionRange)) {
        return reject(new Error("Invalid appVersionRange"));
      }

      tracking.deviceSelectRequested(manifest);

      let done = false;
      return uiDeviceSelect({
        appName,
        devices,
        canStart: () => {
          if (!device.ref.current) return true;
          if (!done) {
            done = true;
            tracking.deviceSelectFail(manifest);
            reject(new Error("Device already opened"));
          }
          return false;
        },
        onSuccess: ({ device: deviceParam, appAndVersion }) => {
          if (done) return;
          done = true;

          if (!deviceParam) {
            tracking.deviceSelectFail(manifest);
            reject(new Error("No device"));
            return;
          }
          const mismatch = getDeviceMismatchError(deviceParam.modelId, appAndVersion, {
            appVersionRange,
            devices,
          });
          if (mismatch) {
            tracking.deviceSelectFail(manifest);
            reject(mismatch);
            return;
          }
          if (device.ref.current) {
            tracking.deviceSelectFail(manifest);
            reject(new Error("Device already opened"));
            return;
          }
          tracking.deviceSelectSuccess(manifest);
          resolve(deviceParam.deviceId);
        },
        onCancel: () => {
          if (done) return;
          done = true;
          tracking.deviceSelectFail(manifest);
          reject(new Error("User cancelled"));
        },
      });
    });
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
