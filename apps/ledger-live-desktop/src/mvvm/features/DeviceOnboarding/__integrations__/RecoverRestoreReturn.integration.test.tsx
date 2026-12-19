import React from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { NEVER } from "rxjs";
import {
  CommandResultFactory,
  DeviceModelId as DmkDeviceModelId,
  type ConnectedDevice,
} from "@ledgerhq/device-management-kit";
import {
  connectNewDevice,
  DeviceManagementKitTransport,
  getDeviceManagementKit,
  useDeviceManagementKit,
  webHidTransportIdentifier,
} from "@ledgerhq/live-dmk-desktop";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { OnboardingStep } from "@features/platform-device-onboarding";
import {
  createFakeOnboardingDmk,
  createOsVersionResponse,
} from "@features/platform-device-onboarding/testing";
import { onboardingPages } from "@features/platform-device-onboarding-analytics";
import { recoverRestoreTestIds, setupTestIds } from "@features/flow-device-onboarding/testing";
import { DUMMY_ID_STR, initialIdentitiesState } from "@domain/entity-client-identity";
import { track, trackPage } from "@shared/analytics";
import { act, render, screen, withFlagOverrides } from "tests/testSetup";
import { RecoverRouteGuard } from "LLD/features/LargeScreenUpsell/RecoverTriggerModal/RecoverRouteGuard";
import RecoverRestore from "~/renderer/components/RecoverRestore";
import { useDeepLinkHandler } from "~/renderer/hooks/useDeeplinking/useDeepLinkHandler";
import { resetStore, setStoreValue } from "~/renderer/store";
import { t } from "~/renderer/i18n/init";
import DeviceOnboardingConnect from "../screens/Connect";
import { DEVICE_ONBOARDING_CONNECT_ROUTE } from "../utils/routes";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  connectNewDevice: jest.fn(),
  getDeviceManagementKit: jest.fn(),
  useDeviceManagementKit: jest.fn(),
}));

let mockTransport: DeviceManagementKitTransport;
jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({
  ...jest.requireActual("@ledgerhq/live-common/hw/deviceAccess"),
  withDevice: () => (job: (transport: unknown) => unknown) => job(mockTransport),
}));

const mockGetVersion = jest.fn();
jest.mock("@ledgerhq/live-common/device/use-cases/getVersionUseCase", () => ({
  getVersion: () => mockGetVersion(),
}));

type StaxOptions = {
  step?: OnboardingStep;
  deviceId?: string;
  transportId?: string;
  isGenuine?: boolean;
};

function connectStax({
  step = OnboardingStep.RecoverRestore,
  deviceId = "stax-id",
  transportId = "stax-id",
  isGenuine = true,
}: StaxOptions) {
  const connectedDevice: ConnectedDevice = {
    id: deviceId,
    sessionId: "stax-session",
    modelId: DmkDeviceModelId.STAX,
    name: "Ledger Stax",
    type: "USB",
    transport: webHidTransportIdentifier,
  };
  const data = createOsVersionResponse({
    onboardingState: step,
    numberOfWords: 24,
    currentWordIndex: 0,
  });
  const fake = createFakeOnboardingDmk({
    osVersion: [CommandResultFactory({ data })],
    genuineCheck: [{ completes: { isGenuine } }],
    firmwareCheck: [{ completes: [] }],
  });
  const dmk = Object.assign(fake.dmk, {
    listConnectedDevices: () => [],
    getConnectedDevice: ({ sessionId }: { sessionId: string }) =>
      sessionId === "recover-session" ? { ...connectedDevice, id: transportId } : connectedDevice,
    getDeviceSessionState: () => NEVER,
    disconnect: async () => undefined,
  });
  mockTransport = new DeviceManagementKitTransport(dmk, "recover-session");
  jest.mocked(getDeviceManagementKit).mockReturnValue(dmk);
  jest.mocked(useDeviceManagementKit).mockReturnValue(dmk);
  jest.mocked(connectNewDevice).mockImplementation(({ onConnected }) => {
    onConnected({
      dmk,
      connectedDevice,
      sessionId: connectedDevice.sessionId,
      compatDeviceId: deviceId,
      compatDeviceName: connectedDevice.name,
      compatDeviceWired: true,
    });
    return NEVER;
  });
  return fake;
}

type EntryOptions = StaxOptions & {
  enabled?: boolean;
  connectUnseededDevice?: boolean;
  isOnboarded?: boolean;
  fromRecover?: boolean;
  hasCompletedOnboarding?: boolean;
  isLocked?: boolean;
  currentDeviceId?: string;
  otherDeviceIds?: string[];
  hasRestoreContext?: boolean;
};

const restoreState = { deviceId: "stax-id", restoreDeviceModelId: DeviceModelId.stax };
const restoreStatusKey = `ONBOARDED_VIA_RECOVER_RESTORE_USER_${DUMMY_ID_STR}`;

function RecoverLinks() {
  const { handler } = useDeepLinkHandler();
  return (
    <>
      <button onClick={() => handler("ledgerwallet://recover/protect-prod?step=email", false)}>
        Email link
      </button>
      <button onClick={() => handler("ledgerwallet://recover-restore-flow", false)}>
        Cancel restore
      </button>
    </>
  );
}

async function renderEntry({
  enabled = true,
  connectUnseededDevice = true,
  isOnboarded = false,
  fromRecover = true,
  hasCompletedOnboarding = false,
  isLocked = false,
  currentDeviceId = "stax-id",
  otherDeviceIds = [],
  hasRestoreContext = true,
  ...stax
}: EntryOptions = {}) {
  const fake = connectStax(stax);
  const restoreStep = Buffer.from([0, 0, 0, 0x0d]);
  const ready = Buffer.from([0x04, 0, 0, 0x0b]);
  mockGetVersion.mockResolvedValue({ flags: isOnboarded ? ready : restoreStep });
  const router = createMemoryRouter(
    [
      { path: "/start", element: <p>Before Recover</p> },
      {
        path: "/recover/:appId",
        element: (
          <RecoverRouteGuard>
            <RecoverLinks />
          </RecoverRouteGuard>
        ),
      },
      { path: "/recover-restore", element: <RecoverRestore /> },
      { path: DEVICE_ONBOARDING_CONNECT_ROUTE, element: <DeviceOnboardingConnect /> },
      { path: "/onboarding/sync/stax", element: <p>Legacy setup</p> },
    ],
    {
      initialEntries: [
        "/start",
        ...(fromRecover && hasRestoreContext
          ? [
              {
                pathname: DEVICE_ONBOARDING_CONNECT_ROUTE,
                state: { fromRecover: true, deviceId: restoreState.deviceId },
              },
            ]
          : []),
        fromRecover
          ? {
              pathname: "/recover/protect-prod",
              search: "?redirectTo=restore",
              state: hasRestoreContext ? restoreState : null,
            }
          : DEVICE_ONBOARDING_CONNECT_ROUTE,
      ],
    },
  );
  const { store, user } = render(<RouterProvider router={router} />, {
    skipRouter: true,
    initialState: {
      ...withFlagOverrides({
        deviceOnboarding: {
          enabled,
          params: { connectSeededDevice: true, connectUnseededDevice, recover: true },
        },
        protectServicesDesktop: { enabled: true, params: { protectId: "protect-prod" } },
        largeScreenUpsell: { enabled: true },
      }),
      identities: initialIdentitiesState,
      settings: {
        hasCompletedOnboarding,
        devicesModelList: hasCompletedOnboarding ? [DeviceModelId.nanoS] : [],
      },
      application: { isLocked },
      devices: {
        currentDevice: { deviceId: currentDeviceId, modelId: DeviceModelId.stax, wired: true },
        devices: [...otherDeviceIds, currentDeviceId].map(deviceId => ({
          deviceId,
          modelId: DeviceModelId.stax,
          wired: true,
        })),
      },
    },
  });

  if (fromRecover) {
    await user.click(screen.getByRole("button", { name: "Cancel restore" }));
  }
  return { router, fake, store, user };
}

describe("Recover restore return", () => {
  beforeEach(() => jest.clearAllMocks());
  afterEach(() => resetStore());

  it("should show Recover again after the device checks without asking to start setup again", async () => {
    const { router, fake } = await renderEntry();

    expect(await screen.findByTestId(recoverRestoreTestIds.screen)).toBeVisible();
    expect(fake.genuineCheckRuns()).toBe(1);
    expect(fake.firmwareCheckRuns()).toBe(1);
    const pages = jest.mocked(trackPage).mock.calls.map(([page]) => page.category);
    expect(pages).not.toContain(onboardingPages.introKaraoke);
    expect(pages).toContain(onboardingPages.restoreRecover);
    expect(router.state.location).toMatchObject({
      pathname: DEVICE_ONBOARDING_CONNECT_ROUTE,
      state: { fromRecover: true, deviceId: "stax-id" },
    });
    expect(router.state.historyAction).toBe("POP");
  });

  it("should open Recover for a Stax even if only a Nano S was saved previously", async () => {
    const { router, store, user } = await renderEntry({ hasCompletedOnboarding: true });
    expect(await screen.findByText(t("deviceOnboarding.recover.restore.title"))).toBeVisible();
    jest.mocked(track).mockClear();
    await user.click(screen.getByTestId(recoverRestoreTestIds.continue));

    expect(screen.getByRole("button", { name: "Cancel restore" })).toBeVisible();
    expect(router.state.historyAction).toBe("PUSH");
    expect(router.state.location).toMatchObject({
      pathname: "/recover/protect-prod",
      state: restoreState,
    });
    const query = new URLSearchParams(router.state.location.search);
    expect(query.get("redirectTo")).toBe("restore");
    expect(query.get("source")).toBe("lld-restore-with-recover");
    expect(store.getState().settings.hasCompletedOnboarding).toBe(true);
    const clicks = jest.mocked(track).mock.calls.filter(([event]) => event === "button_clicked");
    expect(clicks).toEqual([
      [
        "button_clicked",
        expect.objectContaining({
          button: "Continue to Ledger Recover",
          page: "Onboarding - Restore with Recover",
          seedConfiguration: "recover_seed",
        }),
      ],
    ]);
  });

  it.each([
    { status: "true", isLocked: false, expected: true },
    { status: "false", isLocked: false, expected: false },
    { status: "true", isLocked: true, expected: false },
  ])(
    "should apply Recover status $status on Continue (locked: $isLocked)",
    async ({ status, isLocked, expected }) => {
      const { store, user } = await renderEntry({ isLocked });
      const button = await screen.findByTestId(recoverRestoreTestIds.continue);
      await setStoreValue(restoreStatusKey, status, "protect-prod");
      await user.click(button);
      expect(store.getState().settings.hasCompletedOnboarding).toBe(expected);
    },
  );

  it("should show the restore choice without navigating or confirming on Close", async () => {
    const { router, store, user } = await renderEntry();
    const button = await screen.findByTestId(recoverRestoreTestIds.close);
    await setStoreValue(restoreStatusKey, "true", "protect-prod");
    await user.click(button);
    expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();
    expect(router.state.location.pathname).toBe(DEVICE_ONBOARDING_CONNECT_ROUTE);
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("should preserve the device across email links and leave no Recover page behind on Back", async () => {
    const { router, user } = await renderEntry({ fromRecover: false });
    for (let phrase = 1; phrase <= 3; phrase++) {
      await user.click(await screen.findByTestId("karaoke-advance"));
    }
    await user.click(screen.getByTestId("device-onboarding-karaoke-action"));
    await user.click(await screen.findByTestId(recoverRestoreTestIds.continue));
    await user.click(screen.getByRole("button", { name: "Email link" }));
    expect(router.state.location).toMatchObject({ search: "?step=email", state: restoreState });
    expect(router.state.historyAction).toBe("REPLACE");
    await user.click(screen.getByRole("button", { name: "Cancel restore" }));
    expect(await screen.findByTestId(recoverRestoreTestIds.screen)).toBeVisible();
    expect(router.state.location.state).toMatchObject({ deviceId: "stax-id" });
    await act(() => router.navigate(-1));
    expect(screen.getByText("Before Recover")).toBeVisible();
  });

  it("should prefer the original Stax over the last discovered Stax", async () => {
    await renderEntry({ currentDeviceId: "another-stax", otherDeviceIds: ["stax-id"] });
    expect(await screen.findByTestId(recoverRestoreTestIds.screen)).toBeVisible();
  });

  it("should allow manual setup without auto-resuming if the USB id changed before returning", async () => {
    const { fake } = await renderEntry({
      currentDeviceId: "another-stax",
      transportId: "another-stax",
      deviceId: "another-stax",
    });
    expect(await screen.findByTestId("device-onboarding-karaoke")).toBeVisible();
    expect(fake.genuineCheckRuns()).toBe(0);
  });

  it("should not read another device when the active DMK session belongs to it", async () => {
    await renderEntry({ transportId: "another-stax" });
    expect(await screen.findByText(/sorry, connection failed/i)).toBeVisible();
    expect(mockGetVersion).not.toHaveBeenCalled();
    expect(connectNewDevice).not.toHaveBeenCalled();
  });

  it("should block the return to Recover when the device is not genuine", async () => {
    const { fake } = await renderEntry({ isGenuine: false });

    expect(await screen.findByTestId(setupTestIds.notGenuineSheet)).toBeVisible();
    expect(screen.queryByTestId(recoverRestoreTestIds.screen)).toBeNull();
    expect(fake.firmwareCheckRuns()).toBe(0);
  });

  it.each([
    { fromRecover: false },
    { hasRestoreContext: false },
    { step: OnboardingStep.Pin },
    { deviceId: "another-stax" },
  ])("should still ask to start setup for %j", async options => {
    const { fake } = await renderEntry(options);

    expect(await screen.findByTestId("device-onboarding-karaoke")).toBeVisible();
    expect(fake.genuineCheckRuns()).toBe(0);
  });

  it.each([
    { enabled: false, connectUnseededDevice: true },
    { enabled: true, connectUnseededDevice: false },
  ])(
    "should keep the legacy Stax route when enabled=$enabled and connectUnseededDevice=$connectUnseededDevice",
    async flags => {
      const { router } = await renderEntry(flags);

      expect(await screen.findByText("Legacy setup")).toBeVisible();
      expect(router.state.location).toMatchObject({
        pathname: "/onboarding/sync/stax",
        state: { fromRecover: true },
      });
    },
  );

  it("should not restart onboarding after Recover has restored the device", async () => {
    const { router } = await renderEntry({ isOnboarded: true });

    expect(await screen.findByText(/already setup with a Secret Recovery Phrase/i)).toBeVisible();
    expect(router.state.location.pathname).toBe("/recover-restore");
  });
});
