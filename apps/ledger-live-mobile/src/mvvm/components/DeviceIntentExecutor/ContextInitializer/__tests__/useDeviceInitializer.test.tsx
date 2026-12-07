import { Subject } from "rxjs";
import { renderHook } from "@tests/test-renderer";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { DeviceId } from "@domain/entity-client-identity";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import {
  FinalStateType,
  getEnsureAppReadyFailure,
  ledgerToDmkDeviceIdMap,
  type EnsureAppReadyState,
} from "@ledgerhq/live-dmk-shared";
import { ensureAppReadyUseCase } from "@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase";
import type { State } from "~/reducers/types";
import ContextInitializer from "..";
import { useDeviceInitializer } from "../useDeviceInitializer";
import { getConnectedDeviceTrackingProperties } from "../../utils/trackDeviceIntent";
import type { InitializationInput } from "../../types";

jest.mock("@ledgerhq/live-common/device/use-cases/ensureAppReady/ensureAppReadyUseCase", () => ({
  ensureAppReadyUseCase: jest.fn(),
}));

const mockedEnsureAppReadyUseCase = jest.mocked(ensureAppReadyUseCase);

const connectionResult = {
  dmk: { name: "dmk" },
  sessionId: "session-1",
  compatDeviceId: "device-id",
  compatDeviceName: "Ledger Nano X",
  compatDeviceWired: false,
  connectedDevice: { modelId: ledgerToDmkDeviceIdMap[DeviceModelId.nanoX] },
} as unknown as DeviceConnectionResult;

const input: InitializationInput = {
  appName: "Ethereum",
  dependencies: ["1inch"],
  requireLatestFirmware: false,
};

function renderDeviceInitializer({ dependencies = {} } = {}) {
  const states = new Subject<EnsureAppReadyState>();
  mockedEnsureAppReadyUseCase.mockReturnValue(states.asObservable());
  const reportFailure = jest.fn();
  const rendered = renderHook(
    () => useDeviceInitializer({ reportFailure, initializerConfig: { dependencies } }),
    {
      overrideInitialState: (state: State): State => ({
        ...state,
        settings: { ...state.settings, deprecationDoNotRemind: ["Ethereum"] },
      }),
    },
  );
  const runJob = () =>
    rendered.result.current
      .job({ deviceConnectionResult: connectionResult, input, onResult: jest.fn() })
      .subscribe();
  return { ...rendered, states, reportFailure, runJob };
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
        sessionId: "session-1",
        input,
        deprecationDismissedCurrencyNames: ["Ethereum"],
        dependencies,
      }),
    );
  });

  it("GIVEN the Connect App side effects, WHEN they observe device metadata, THEN they should update the mobile stores", () => {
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
    expect(state.settings.seenDevices).toEqual([
      { modelId: DeviceModelId.nanoX, deviceInfo, apps },
    ]);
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
