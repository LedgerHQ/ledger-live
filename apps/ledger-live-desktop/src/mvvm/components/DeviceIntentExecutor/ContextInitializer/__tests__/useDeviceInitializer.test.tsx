import React from "react";
import { Subject } from "rxjs";
import { Provider } from "react-redux";
import { renderHook } from "@testing-library/react";
import { DeviceId } from "@domain/entity-client-identity";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import {
  FinalStateType,
  getEnsureAppReadyFailure,
  type EnsureAppReadyState,
} from "@ledgerhq/live-dmk-shared";
import { ensureAppReadyUseCase } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { State } from "~/renderer/reducers";
import { INITIAL_STATE as INITIAL_SETTINGS_STATE } from "~/renderer/reducers/settings";
import createStore from "~/state-manager/configureStore";
import ContextInitializer from "..";
import { useDeviceInitializer } from "../useDeviceInitializer";
import { connectionResult, deviceInitializationInput } from "../testUtils";
import { getConnectedDeviceTrackingProperties } from "../../utils/trackDeviceIntent";

jest.mock("@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase", () => ({
  ensureAppReadyUseCase: jest.fn(),
}));

const mockedEnsureAppReadyUseCase = jest.mocked(ensureAppReadyUseCase);

function renderDeviceInitializer({ dependencies = {} } = {}) {
  const states = new Subject<EnsureAppReadyState>();
  mockedEnsureAppReadyUseCase.mockReturnValue(states.asObservable());
  const reportFailure = jest.fn();
  const store = createStore({
    state: {
      settings: { ...INITIAL_SETTINGS_STATE, deprecationDoNotRemind: ["Ethereum"] },
    } as State,
    fetchRemoteFlags: null,
  });
  const rendered = renderHook(
    () => useDeviceInitializer({ reportFailure, initializerConfig: { dependencies } }),
    { wrapper: ({ children }) => <Provider store={store}>{children}</Provider> },
  );
  const runJob = () =>
    rendered.result.current
      .job({
        deviceConnectionResult: connectionResult,
        input: deviceInitializationInput,
        onResult: jest.fn(),
      })
      .subscribe();
  return { ...rendered, store, states, reportFailure, runJob };
}

describe("useDeviceInitializer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("GIVEN the app's initializer, WHEN it is built, THEN it should render with the ContextInitializer component", () => {
    // GIVEN / WHEN
    const { result } = renderDeviceInitializer();

    // THEN
    expect(result.current.component).toBe(ContextInitializer);
  });

  it("GIVEN the job runs, WHEN it starts Connect App, THEN it should pass the session, the input, the dismissed currencies and the config dependencies", () => {
    // GIVEN
    const dependencies = { shouldUpgrade: jest.fn() };
    const { runJob } = renderDeviceInitializer({ dependencies });

    // WHEN
    runJob();

    // THEN
    expect(mockedEnsureAppReadyUseCase).toHaveBeenCalledWith(
      expect.objectContaining({
        dmk: connectionResult.dmk,
        sessionId: connectionResult.sessionId,
        input: deviceInitializationInput,
        deprecationDismissedCurrencyNames: ["Ethereum"],
        dependencies,
      }),
    );
  });

  it("GIVEN the Connect App side effects, WHEN they observe device metadata, THEN they should update the desktop stores", () => {
    // GIVEN
    const { runJob, store } = renderDeviceInitializer();
    runJob();
    const { sideEffects } = mockedEnsureAppReadyUseCase.mock.calls[0][0];
    const deviceId = DeviceId.fromString("010203");
    const deviceInfo = { version: "2.0.0" } as DeviceInfo;
    const apps = [{ name: "Bitcoin", version: "2.2.0" }];

    // WHEN
    sideEffects.onDeviceIdObserved(deviceId);
    sideEffects.onLastSeenDeviceInfoObserved({
      modelId: DeviceModelId.nanoX,
      deviceInfo,
      apps,
      latestFirmware: null,
    });

    // THEN
    const state = store.getState();
    expect(state.identities.deviceIds).toHaveLength(1);
    expect(state.identities.deviceIds[0].equals(deviceId)).toBe(true);
    expect(state.settings.lastSeenDevice).toEqual({
      modelId: DeviceModelId.nanoX,
      deviceInfo,
      apps,
    });
    expect(state.settings.latestFirmware).toBeNull();
    expect(state.settings.devicesModelList).toContain(DeviceModelId.nanoX);
  });

  it("GIVEN the job runs, WHEN Connect App emits a failure, THEN it should report it with the device", () => {
    // GIVEN
    const { runJob, states, reportFailure } = renderDeviceInitializer();
    runJob();
    const failure: EnsureAppReadyState = { type: FinalStateType.Error, error: new Error("boom") };

    // WHEN
    states.next(failure);

    // THEN
    expect(reportFailure).toHaveBeenCalledWith(
      getEnsureAppReadyFailure(
        failure,
        getConnectedDeviceTrackingProperties(connectionResult.connectedDevice),
      ),
    );
  });
});
