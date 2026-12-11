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
  it("rejects and tracks fail when the UI hook throws synchronously", async () => {
    const uiDeviceTransport = jest.fn(() => {
      throw new Error("ui crashed");
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("ui crashed");
    expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects with an Error when the UI hook throws a non-Error value", async () => {
    const uiDeviceTransport = jest.fn(() => {
      throw "ui crashed";
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    const rejection = handler({ appName: "Bitcoin" } as never);
    await expect(rejection).rejects.toBeInstanceOf(Error);
    await expect(rejection).rejects.toThrow("ui crashed");
  });

  it("keeps the outcome when the UI hook throws after settling", async () => {
    const uiDeviceTransport = jest.fn(params => {
      params.onSuccess(okResult);
      throw new Error("late crash");
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceTransport });
    const handler = createDeviceTransportHandler(getDepsFrom(deps));

    await expect(handler({ appName: "Bitcoin" } as never)).resolves.toBe("1");
    expect(deps.tracking.deviceTransportFail).not.toHaveBeenCalled();
  });
  describe("when a callback throws", () => {
    it("closes the opened transport, rejects and tracks fail when success tracking throws", async () => {
      let captured: any;
      const uiDeviceTransport = jest.fn(params => (captured = params));
      const device = makeDevice();
      const deps = makeHandlerDeps({ device, uiDeviceTransport });
      jest.mocked(deps.tracking.deviceTransportSuccess).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceTransportHandler(getDepsFrom(deps));

      const promise = handler({ appName: "Bitcoin" } as never);
      captured.onSuccess(okResult);

      await expect(promise).rejects.toThrow("tracking failed");
      expect(device.subscribe).toHaveBeenCalledWith("dev-1");
      expect(device.close).toHaveBeenCalledTimes(1);
      expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
    });

    it("rejects and tracks fail when device.subscribe throws", async () => {
      let captured: any;
      const uiDeviceTransport = jest.fn(params => (captured = params));
      const device = makeDevice({
        subscribe: jest.fn(() => {
          throw new Error("subscribe failed");
        }),
      });
      const deps = makeHandlerDeps({ device, uiDeviceTransport });
      const handler = createDeviceTransportHandler(getDepsFrom(deps));

      const promise = handler({ appName: "Bitcoin" } as never);
      captured.onSuccess(okResult);

      await expect(promise).rejects.toThrow("subscribe failed");
      expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
      expect(device.close).not.toHaveBeenCalled();
      expect(deps.tracking.deviceTransportSuccess).not.toHaveBeenCalled();
    });

    it("rejects with the cancel error when fail tracking throws", async () => {
      let captured: any;
      const uiDeviceTransport = jest.fn(params => (captured = params));
      const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceTransport });
      jest.mocked(deps.tracking.deviceTransportFail).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceTransportHandler(getDepsFrom(deps));

      const promise = handler({ appName: "Bitcoin" } as never);
      captured.onCancel();

      await expect(promise).rejects.toThrow("User cancelled");
    });

    it("rejects when a callback invoked synchronously by the UI hook throws", async () => {
      const uiDeviceTransport = jest.fn(params => params.onSuccess(okResult));
      const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceTransport });
      jest.mocked(deps.tracking.deviceTransportSuccess).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceTransportHandler(getDepsFrom(deps));

      await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("tracking failed");
      expect(deps.tracking.deviceTransportFail).toHaveBeenCalledWith(deps.manifest);
    });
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
  it("rejects and tracks fail when the UI hook throws synchronously", async () => {
    const uiDeviceSelect = jest.fn(() => {
      throw new Error("ui crashed");
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));

    await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("ui crashed");
    expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
  });

  it("rejects with an Error when the UI hook throws a non-Error value", async () => {
    const uiDeviceSelect = jest.fn(() => {
      throw "ui crashed";
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));

    const rejection = handler({ appName: "Bitcoin" } as never);
    await expect(rejection).rejects.toBeInstanceOf(Error);
    await expect(rejection).rejects.toThrow("ui crashed");
  });

  it("keeps the outcome when the UI hook throws after settling", async () => {
    const uiDeviceSelect = jest.fn(params => {
      params.onSuccess(okResult);
      throw new Error("late crash");
    });
    const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
    const handler = createDeviceSelectHandler(getDepsFrom(deps));

    await expect(handler({ appName: "Bitcoin" } as never)).resolves.toBe("dev-1");
    expect(deps.tracking.deviceSelectFail).not.toHaveBeenCalled();
  });
  describe("when a callback throws", () => {
    it("rejects and tracks fail when success tracking throws", async () => {
      let captured: any;
      const uiDeviceSelect = jest.fn(params => (captured = params));
      const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
      jest.mocked(deps.tracking.deviceSelectSuccess).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceSelectHandler(getDepsFrom(deps));

      const promise = handler({ appName: "Bitcoin" } as never);
      captured.onSuccess(okResult);

      await expect(promise).rejects.toThrow("tracking failed");
      expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
    });

    it("rejects with the cancel error when fail tracking throws", async () => {
      let captured: any;
      const uiDeviceSelect = jest.fn(params => (captured = params));
      const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
      jest.mocked(deps.tracking.deviceSelectFail).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceSelectHandler(getDepsFrom(deps));

      const promise = handler({ appName: "Bitcoin" } as never);
      captured.onCancel();

      await expect(promise).rejects.toThrow("User cancelled");
    });

    it("rejects when a callback invoked synchronously by the UI hook throws", async () => {
      const uiDeviceSelect = jest.fn(params => params.onSuccess(okResult));
      const deps = makeHandlerDeps({ device: makeDevice(), uiDeviceSelect });
      jest.mocked(deps.tracking.deviceSelectSuccess).mockImplementation(() => {
        throw new Error("tracking failed");
      });
      const handler = createDeviceSelectHandler(getDepsFrom(deps));

      await expect(handler({ appName: "Bitcoin" } as never)).rejects.toThrow("tracking failed");
      expect(deps.tracking.deviceSelectFail).toHaveBeenCalledWith(deps.manifest);
    });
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
