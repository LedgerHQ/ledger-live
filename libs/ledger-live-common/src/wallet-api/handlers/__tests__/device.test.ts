import type { RefObject } from "react";
import type { Subject } from "rxjs";
import {
  createDeviceTransportHandler,
  createDeviceSelectHandler,
  createDeviceOpenHandler,
  createDeviceExchangeHandler,
  createDeviceCloseHandler,
} from "../device";
import { getDepsFrom, makeHandlerDeps } from "./testHelpers";
import type { DeviceTransport } from "../types";
import type { BidirectionalEvent } from "../../../hw/openTransportAsSubject";

type AnyEvent = Subject<BidirectionalEvent> | undefined;

function makeDevice(overrides: Partial<DeviceTransport> = {}): DeviceTransport {
  return {
    ref: { current: undefined } as RefObject<AnyEvent>,
    subscribe: jest.fn(),
    close: jest.fn(),
    exchange: jest.fn(() => Promise.resolve("exchanged")),
    ...overrides,
  };
}

const okResult = {
  device: { deviceId: "dev-1", modelId: "nanoX" },
  appAndVersion: { name: "Bitcoin", version: "2.1.0", flags: 0 },
};

describe("device.transport handler", () => {
  it("rejects when the UI handler is not configured", async () => {
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device: makeDevice() })),
    );
    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow(
      "device.transport UI handler not configured",
    );
  });

  it("rejects when a device is already opened", async () => {
    const device = makeDevice({ ref: { current: {} } as RefObject<AnyEvent> });
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport: jest.fn() })),
    );
    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("Device already opened");
  });

  it("subscribes and resolves '1' on success", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => {
      captured = params;
    });
    const deps = makeHandlerDeps({ device, uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    const promise = handler({ appName: "Bitcoin" } as never);
    expect(deps.tracking.deviceTransportRequested).toHaveBeenCalledWith(deps.manifest);
    captured.onSuccess(okResult);

    await expect(promise).resolves.toBe("1");
    expect(device.subscribe).toHaveBeenCalledWith("dev-1");
    expect(deps.tracking.deviceTransportSuccess).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects when no device is returned", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => (captured = params));
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport })),
    );
    const promise = handler({ appName: "Bitcoin" } as never);
    captured.onSuccess({ device: undefined, appAndVersion: undefined });
    await expect(promise).rejects.toThrow("No device");
  });

  it("forwards devices to uiDeviceTransport", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => {
      captured = params;
    });
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport })),
    );

    const promise = handler({ appName: "Bitcoin", devices: ["nanoX", "stax"] } as never);
    expect(uiDeviceTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        appName: "Bitcoin",
        devices: ["nanoX", "stax"],
      }),
    );
    captured.onSuccess(okResult);
    await expect(promise).resolves.toBe("1");
  });

  it("rejects when the device model is not in the allowed devices list", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => (captured = params));
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport })),
    );
    const promise = handler({ appName: "Bitcoin", devices: ["stax"] } as never);
    captured.onSuccess(okResult);
    await expect(promise).rejects.toThrow("Device not in the devices list");
  });

  it("rejects when the app version does not satisfy the range", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));
    const promise = handler({
      appName: "Bitcoin",
      appVersionRange: ">=3.0.0",
    } as never);
    captured.onSuccess(okResult);
    await expect(promise).rejects.toThrow("App version doesn't satisfy the range");
    expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceTransportSuccess).not.toHaveBeenCalled();
  });

  it("rejects when appVersionRange is invalid", async () => {
    const device = makeDevice();
    const uiDeviceTransport = jest.fn();
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport })),
    );
    await expect(
      handler({ appName: "Bitcoin", appVersionRange: "not-a-range" } as never),
    ).rejects.toThrow("Invalid appVersionRange");
    expect(uiDeviceTransport).not.toHaveBeenCalled();
  });

  it("rejects and tracks fail on cancel", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));
    const promise = handler({ appName: "Bitcoin" } as never);
    captured.onCancel();
    await expect(promise).rejects.toThrow("User cancelled");
    expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("settles only once (later onCancel ignored after onSuccess)", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceTransport = jest.fn(params => (captured = params));
    const handler = createDeviceTransportHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceTransport })),
    );
    const promise = handler({ appName: "Bitcoin" } as never);
    captured.onSuccess(okResult);
    captured.onCancel();
    await expect(promise).resolves.toBe("1");
  });

  it("rejects a queued second request if a transport was opened before it completes", async () => {
    const ref = { current: undefined as AnyEvent };
    const subscribe = jest.fn(() => {
      ref.current = {} as AnyEvent;
    });
    const device = makeDevice({ ref: ref as RefObject<AnyEvent>, subscribe });
    const capturedCalls: any[] = [];
    const uiDeviceTransport = jest.fn(params => {
      capturedCalls.push(params);
    });
    const deps = makeHandlerDeps({ device, uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    const firstPromise = handler({ appName: "Bitcoin" } as never);
    const secondPromise = handler({ appName: "Ethereum" } as never);

    capturedCalls[0].onSuccess(okResult);
    await expect(firstPromise).resolves.toBe("1");

    capturedCalls[1].onSuccess(okResult);
    await expect(secondPromise).rejects.toThrow("Device already opened");
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(deps.tracking.deviceTransportSuccess).toHaveBeenCalledTimes(1);
    expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects a queued request via canStart before mounting UI if a transport is already opened", async () => {
    const ref = { current: undefined as AnyEvent };
    const subscribe = jest.fn(() => {
      ref.current = {} as AnyEvent;
    });
    const device = makeDevice({ ref: ref as RefObject<AnyEvent>, subscribe });
    const capturedCalls: any[] = [];
    const uiDeviceTransport = jest.fn(params => {
      capturedCalls.push(params);
    });
    const deps = makeHandlerDeps({ device, uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    const firstPromise = handler({ appName: "Bitcoin" } as never);
    const secondPromise = handler({ appName: "Ethereum" } as never);

    expect(capturedCalls[0].canStart()).toBe(true);
    capturedCalls[0].onSuccess(okResult);
    await expect(firstPromise).resolves.toBe("1");

    expect(capturedCalls[1].canStart()).toBe(false);
    await expect(secondPromise).rejects.toThrow("Device already opened");
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
  });
});

describe("device.select handler", () => {
  it("rejects when the UI handler is not configured", async () => {
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device: makeDevice() })),
    );
    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow(
      "device.select UI handler not configured",
    );
  });

  it("rejects when a device is already opened", async () => {
    const device = makeDevice({ ref: { current: {} } as RefObject<AnyEvent> });
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceSelect: jest.fn() })),
    );
    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("Device already opened");
  });

  it("resolves with the deviceId on success", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));
    const promise = handler({ appName: "Bitcoin" } as never);
    expect(deps.tracking.deviceSelectRequested).toHaveBeenCalledWith(deps.manifest);
    captured.onSuccess(okResult);
    await expect(promise).resolves.toBe("dev-1");
    expect(deps.tracking.deviceSelectSuccess).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects when no device is returned", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceSelect })),
    );
    const promise = handler({ appName: "Bitcoin" } as never);
    captured.onSuccess({ device: undefined, appAndVersion: undefined });
    await expect(promise).rejects.toThrow("No device");
  });

  it("forwards devices to uiDeviceSelect", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceSelect })),
    );

    const promise = handler({ appName: "Bitcoin", devices: ["nanoX", "stax"] } as never);
    expect(uiDeviceSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        appName: "Bitcoin",
        devices: ["nanoX", "stax"],
      }),
    );
    captured.onSuccess(okResult);
    await expect(promise).resolves.toBe("dev-1");
  });

  it("rejects when device model not in the devices list", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceSelect })),
    );
    const promise = handler({ appName: "Bitcoin", devices: ["stax"] } as never);
    captured.onSuccess(okResult);
    await expect(promise).rejects.toThrow("Device not in the devices list");
  });

  it("rejects when the app version does not satisfy the range", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));
    const promise = handler({
      appName: "Bitcoin",
      appVersionRange: ">=3.0.0",
    } as never);
    captured.onSuccess(okResult);
    await expect(promise).rejects.toThrow("App version doesn't satisfy the range");
    expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceSelectSuccess).not.toHaveBeenCalled();
  });

  it("rejects when appVersionRange is invalid", async () => {
    const device = makeDevice();
    const uiDeviceSelect = jest.fn();
    const handler = createDeviceSelectHandler(
      getDepsFrom(makeHandlerDeps({ device, uiDeviceSelect })),
    );
    await expect(
      handler({ appName: "Bitcoin", appVersionRange: "not-a-range" } as never),
    ).rejects.toThrow("Invalid appVersionRange");
    expect(uiDeviceSelect).not.toHaveBeenCalled();
  });

  it("rejects and tracks fail on cancel", async () => {
    const device = makeDevice();
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));
    const promise = handler({ appName: "Bitcoin" } as never);
    captured.onCancel();
    await expect(promise).rejects.toThrow("User cancelled");
    expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects a queued select request via canStart if a transport was opened before activation", async () => {
    const ref = { current: undefined as AnyEvent };
    const device = makeDevice({ ref: ref as RefObject<AnyEvent> });
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));

    const promise = handler({ appName: "Ethereum" } as never);
    expect(captured.canStart()).toBe(true);

    ref.current = {} as AnyEvent;
    expect(captured.canStart()).toBe(false);
    await expect(promise).rejects.toThrow("Device already opened");
    expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects a select request onSuccess if a transport was opened while UI was active", async () => {
    const ref = { current: undefined as AnyEvent };
    const device = makeDevice({ ref: ref as RefObject<AnyEvent> });
    let captured: any;
    const uiDeviceSelect = jest.fn(params => (captured = params));
    const deps = makeHandlerDeps({ device, uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));

    const promise = handler({ appName: "Ethereum" } as never);
    ref.current = {} as AnyEvent;
    captured.onSuccess(okResult);

    await expect(promise).rejects.toThrow("Device already opened");
    expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
  });
});

describe("device.open handler", () => {
  it("rejects when a device is already opened", async () => {
    const device = makeDevice({ ref: { current: {} } as RefObject<AnyEvent> });
    const handler = createDeviceOpenHandler(getDepsFrom(makeHandlerDeps({ device })));
    await expect(handler({ deviceId: "dev-1" })).rejects.toThrow("Device already opened");
  });

  it("subscribes and returns '1'", () => {
    const device = makeDevice();
    const deps = makeHandlerDeps({ device });
    const handler = createDeviceOpenHandler(getDepsFrom(deps));
    const result = handler({ deviceId: "dev-1" });
    expect(result).toBe("1");
    expect(device.subscribe).toHaveBeenCalledWith("dev-1");
    expect(deps.tracking.deviceOpenRequested).toHaveBeenCalledWith(deps.manifest);
  });
});

describe("device.exchange handler", () => {
  it("rejects when no device is opened", async () => {
    const device = makeDevice();
    const handler = createDeviceExchangeHandler(getDepsFrom(makeHandlerDeps({ device })));
    await expect(handler({ apduHex: "00" } as never)).rejects.toThrow("No device opened");
  });

  it("delegates to device.exchange and tracks success when a device is opened", async () => {
    const device = makeDevice({ ref: { current: {} } as RefObject<AnyEvent> });
    const deps = makeHandlerDeps({ device });
    const handler = createDeviceExchangeHandler(getDepsFrom(deps));
    const params = { apduHex: "00" } as never;
    await expect(handler(params)).resolves.toBe("exchanged");
    expect(device.exchange).toHaveBeenCalledWith(params);
    expect(deps.tracking.deviceExchangeRequested).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceExchangeSuccess).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceExchangeFail).not.toHaveBeenCalled();
  });

  it("tracks failure and rethrows when device.exchange rejects", async () => {
    const device = makeDevice({
      ref: { current: {} } as RefObject<AnyEvent>,
      exchange: jest.fn(() => Promise.reject(new Error("boom"))),
    });
    const deps = makeHandlerDeps({ device });
    const handler = createDeviceExchangeHandler(getDepsFrom(deps));
    await expect(handler({ apduHex: "00" } as never)).rejects.toThrow("boom");
    expect(deps.tracking.deviceExchangeRequested).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceExchangeFail).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceExchangeSuccess).not.toHaveBeenCalled();
  });
});

describe("device.close handler", () => {
  it("rejects when no device is opened", async () => {
    const device = makeDevice();
    const handler = createDeviceCloseHandler(getDepsFrom(makeHandlerDeps({ device })));
    await expect(handler({ transportId: "t-1" })).rejects.toThrow("No device opened");
  });

  it("closes the device and resolves with the transportId", async () => {
    const device = makeDevice({ ref: { current: {} } as RefObject<AnyEvent> });
    const deps = makeHandlerDeps({ device });
    const handler = createDeviceCloseHandler(getDepsFrom(deps));
    await expect(handler({ transportId: "t-1" })).resolves.toBe("t-1");
    expect(device.close).toHaveBeenCalledTimes(1);
    expect(deps.tracking.deviceCloseRequested).toHaveBeenCalledWith(deps.manifest);
    expect(deps.tracking.deviceCloseSuccess).toHaveBeenCalledWith(deps.manifest);
  });
});
