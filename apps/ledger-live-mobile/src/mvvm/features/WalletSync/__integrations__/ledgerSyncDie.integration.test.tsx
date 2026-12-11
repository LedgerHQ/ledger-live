import React, { useState } from "react";
import { BackHandler, type HardwareBackPressEvent, Text, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { track } from "@shared/analytics";
import { act, render, screen, waitFor, within, withFlagOverrides } from "@tests/test-renderer";
import type { ExecutorState } from "@features/platform-device-intent";
import { EMPTY } from "rxjs";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { createKeyRingV1DeviceBridge } from "@features/platform-key-ring/v1";
import {
  commitKeyRingMemberKey,
  createKeyRingClient,
  KeyRingDeviceUnsupportedError,
  KeyRingMemberSchema,
  resetKeyRingState,
  type KeyRingActivateOptions,
  type KeyRingActivation,
  type KeyRingDeviceCallbacks,
  type KeyRingSession,
  type KeyRingTreeUpdate,
  type KeyRingJobState,
  keyRingRuntimeExtra,
  readKeyRingRuntime,
  toKeyRingError,
} from "@features/platform-key-ring";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import AddAccountDrawer from "LLM/features/Accounts/screens/AddAccount";
import { useLedgerSyncActivationStepViewModel } from "LLM/features/Onboarding/screens/SyncOnboardingCompanion/components/LedgerSyncActivationStep/useLedgerSyncActivationStepViewModel";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { NavigatorName, ScreenName } from "~/const";
import { CONNECTION_TYPES } from "~/analytics/hooks/variables";
import { OnboardingType, type State } from "~/reducers/types";
import { WalletSyncNavigatorStackParamList } from "~/components/RootNavigator/types/WalletSyncNavigator";
import ActivationDrawer from "../screens/Activation/ActivationDrawer";
import ManageInstancesDrawer from "../screens/ManageInstances/ManageInstancesDrawer";
import { useManageInstancesDrawer } from "../screens/ManageInstances/useManageInstanceDrawer";
import ManageKeyDrawer from "../screens/ManageKey/ManageKeyDrawer";
import { useManageKeyDrawer } from "../screens/ManageKey/useManageKeyDrawer";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { Steps } from "../types/Activation";
import { AnalyticsEvents } from "../Analytics/enums";
import { KeyRingTreeIdSchema, keyRingInitialState } from "@domain/entity-key-ring";

const mockActivate = jest.fn();
const mockRemoveMember = jest.fn();
const mockForDeviceSession = jest.fn();

// The app client binds each DIE run to a fake client of the session.
jest.mock("@features/platform-key-ring", () => {
  const actual = jest.requireActual("@features/platform-key-ring");
  return {
    ...actual,
    createKeyRingClient: (config: Parameters<typeof actual.createKeyRingClient>[0]) => {
      const client = actual.createKeyRingClient(config);
      jest.spyOn(client, "forDeviceSession").mockImplementation(deviceSession => {
        mockForDeviceSession(deviceSession);
        return jest
          .requireActual("@features/platform-key-ring/testing")
          .fakeKeyRingClient({ activate: mockActivate, removeMember: mockRemoveMember });
      });
      return client;
    },
  };
});

// The error of the last key deletion, which the manage key drawer shows.
const mockDeleteError: { current: Error | null } = { current: null };

jest.mock("../hooks/useDestroyTrustchain", () => ({
  useDestroyTrustchain: () => ({
    deleteMutation: { mutateAsync: jest.fn(), error: mockDeleteError.current },
  }),
}));

// The tests create the member credentials themselves.
jest.mock("../hooks/useInitMemberCredentials", () => ({
  useInitMemberCredentials: () => ({
    memberCredentials: null,
    generateMemberCredentials: jest.fn(),
  }),
}));

const MEMBER = KeyRingMemberSchema.parse({ id: "member-2", name: "Desktop" });

jest.mock("../hooks/useGetMembers", () => ({
  useGetMembers: () => ({
    isLoading: false,
    data: [MEMBER],
    isError: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

type FakeExecutorProps = Readonly<{
  intent: {
    job: (params: object) => {
      subscribe: (observer: object) => { unsubscribe: () => void };
    };
    input: unknown;
    onResult?: (result: unknown) => void;
    component: React.ComponentType<{
      jobState: KeyRingJobState | undefined;
      extraProps: undefined;
      onClose: () => void;
    }>;
  };
  onUserCancel: () => void;
  onExecutorStateChanged: (executorState: ExecutorState) => void;
  onIntentJobStateChanged?: (jobState: KeyRingJobState) => void;
}>;

// The intent the fake executor last mounted, to deliver a result of another job invocation.
const mockMountedIntent: { current: FakeExecutorProps["intent"] | null } = { current: null };

// Runs the real job and renderer on a fake session, in place of the connection and the app setup.
jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const ReactActual = jest.requireActual<typeof React>("react");
  const { View: ViewActual } = jest.requireActual<typeof import("react-native")>("react-native");
  const { buildDeviceConnection, EXTRACTED_CONTEXT, INITIALIZATION_INPUT } = jest.requireActual<
    typeof import("../deviceIntents/__tests__/ledgerSyncIntentTestKit")
  >("../deviceIntents/__tests__/ledgerSyncIntentTestKit");

  function FakeDeviceIntentExecutor({
    intent,
    onUserCancel,
    onExecutorStateChanged,
    onIntentJobStateChanged,
  }: FakeExecutorProps) {
    const [jobState, setJobState] = ReactActual.useState<KeyRingJobState | undefined>();
    mockMountedIntent.current = intent;

    ReactActual.useEffect(() => {
      const connectionResult = buildDeviceConnection("session-1");
      const executorState: Extract<ExecutorState, { type: "executingIntent" }> = {
        type: "executingIntent",
        connectionResult,
        extractedContext: EXTRACTED_CONTEXT,
      };
      onExecutorStateChanged(executorState);
      const subscription = intent
        .job({
          deviceConnectionResult: connectionResult,
          deviceExtractedContext: EXTRACTED_CONTEXT,
          input: intent.input,
          onResult: (result: unknown) => intent.onResult?.(result),
        })
        .subscribe({
          next: (state: KeyRingJobState) => {
            setJobState(state);
            onIntentJobStateChanged?.(state);
          },
        });
      return () => subscription.unsubscribe();
    }, []); // oxlint-disable-line react-hooks/exhaustive-deps

    const Component = intent.component;
    return (
      <ViewActual testID="device-intent-sheet">
        <Component jobState={jobState} extraProps={undefined} onClose={onUserCancel} />
      </ViewActual>
    );
  }

  return {
    buildDeviceInitializationInput: jest.fn().mockResolvedValue(INITIALIZATION_INPUT),
    DeviceIntentExecutor: FakeDeviceIntentExecutor,
  };
});

// Android hardware Back: the last listener added runs first, until one handles it.
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
const backPressEvent: HardwareBackPressEvent = { type: "hardwareBackPress", timeStamp: 0 };
let backListeners: BackListener[] = [];
jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
  backListeners.push(listener);
  return {
    remove: () => {
      backListeners = backListeners.filter(other => other !== listener);
    },
  };
});

function pressBack() {
  act(() => {
    for (const listener of [...backListeners].reverse()) {
      if (listener(backPressEvent)) return;
    }
  });
}

const TRUSTCHAIN = mockKeyRingTreeRecord({
  rootId: KeyRingTreeIdSchema.parse("rootId"),
  applicationPath: "applicationPath",
  walletSyncEncryptionKey: "walletSyncEncryptionKey",
});

const ROTATED_TRUSTCHAIN = mockKeyRingTreeRecord({
  ...TRUSTCHAIN,
  walletSyncEncryptionKey: "rotated",
});

const TREE = keyRingTreeUpdateFixture(TRUSTCHAIN);
const ROTATED_TREE = keyRingTreeUpdateFixture(ROTATED_TRUSTCHAIN);

const streamClient = createKeyRingClient({
  mock: true,
  instanceName: "Ledger Sync DIE test",
  apiBaseUrl: "https://trustchain.test",
  deviceBridge: createKeyRingV1DeviceBridge({
    withDevice: () => () => EMPTY,
    createSessionTransport: () => {
      throw new Error("No device session in this test");
    },
  }),
  runtime: readKeyRingRuntime(
    keyRingRuntimeExtra({ getState: () => ({ trustchain: keyRingInitialState }) }),
  ),
});

// The stream a session opens names its key tree: the public view of what the session holds.
function treeOf(session: KeyRingSession) {
  return streamClient.getStream(session)?.ref ?? null;
}

const MEMBER_CREDENTIALS = { privatekey: "privatekey", pubkey: "pubkey" };

const ENTRY = "Entry";

type TestStackParamList = { [ENTRY]: undefined; [NavigatorName.WalletSync]: undefined };

const RootStack = createNativeStackNavigator<TestStackParamList>();
const WalletSyncStack = createNativeStackNavigator<WalletSyncNavigatorStackParamList>();

function Reached({ route }: { route: { name: string; params?: object } }) {
  return <Text>{`reached ${route.name} ${JSON.stringify(route.params ?? {})}`}</Text>;
}

const WALLET_SYNC_SCREENS = [
  ScreenName.WalletSyncActivationProcess,
  ScreenName.WalletSyncManageInstancesProcess,
  ScreenName.WalletSyncLoading,
  ScreenName.WalletSyncManageKeyDeleteSuccess,
  ScreenName.WalletSyncManageInstancesSuccess,
] as const;

function WalletSyncScreens({ Manage }: Readonly<{ Manage?: React.ComponentType }>) {
  return (
    <WalletSyncStack.Navigator>
      {Manage ? (
        <WalletSyncStack.Screen name={ScreenName.WalletSyncActivated} component={Manage} />
      ) : null}
      {WALLET_SYNC_SCREENS.map(name => (
        <WalletSyncStack.Screen key={name} name={name} component={Reached} />
      ))}
    </WalletSyncStack.Navigator>
  );
}

function withEntry(Entry: React.ComponentType) {
  return function EntryNavigator() {
    return (
      <QueryClientProvider client={new QueryClient()}>
        <RootStack.Navigator initialRouteName={ENTRY}>
          <RootStack.Screen name={ENTRY} component={Entry} />
          <RootStack.Screen name={NavigatorName.WalletSync}>
            {() => <WalletSyncScreens />}
          </RootStack.Screen>
        </RootStack.Navigator>
      </QueryClientProvider>
    );
  };
}

// Opens the entry as the Ledger Sync settings screen, inside the Ledger Sync stack.
function withLedgerSyncSettingsEntry(Entry: React.ComponentType) {
  return function LedgerSyncSettingsNavigator() {
    return (
      <QueryClientProvider client={new QueryClient()}>
        <RootStack.Navigator initialRouteName={NavigatorName.WalletSync}>
          <RootStack.Screen name={NavigatorName.WalletSync}>
            {() => <WalletSyncScreens Manage={Entry} />}
          </RootStack.Screen>
        </RootStack.Navigator>
      </QueryClientProvider>
    );
  };
}

// Ledger Sync settings and the onboarding "Access existing wallet" open this drawer.
const SettingsEntry = withEntry(function SettingsEntryScreen() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <View>
      <Text>entry screen</Text>
      <ActivationDrawer
        startingStep={Steps.ChooseSyncMethod}
        isOpen={isOpen}
        handleClose={() => setIsOpen(false)}
      />
    </View>
  );
});

// Ledger Sync settings open this drawer on the activation step when Ledger Sync is off.
const ActivationEntry = withEntry(function ActivationEntryScreen() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <View>
      <Text>entry screen</Text>
      <ActivationDrawer
        startingStep={Steps.Activation}
        isOpen={isOpen}
        handleClose={() => setIsOpen(false)}
      />
    </View>
  );
});

const AddAccountEntry = withEntry(function AddAccountEntryScreen() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <View>
      <Text>entry screen</Text>
      <AddAccountDrawer isOpened={isOpen} onClose={() => setIsOpen(false)} />
    </View>
  );
});

const ManageInstancesEntry = withLedgerSyncSettingsEntry(function ManageInstancesEntryScreen() {
  const manageInstances = useManageInstancesDrawer();
  const { openDrawer } = manageInstances;
  React.useEffect(openDrawer, [openDrawer]);
  return (
    <View>
      <Text>entry screen</Text>
      <ManageInstancesDrawer {...manageInstances} />
      {manageInstances.deviceIntentStepElement}
    </View>
  );
});

const ManageKeyEntry = withLedgerSyncSettingsEntry(function ManageKeyEntryScreen() {
  const manageKey = useManageKeyDrawer();
  const { openDrawer } = manageKey;
  React.useEffect(openDrawer, [openDrawer]);
  return (
    <View>
      <Text>entry screen</Text>
      <ManageKeyDrawer {...manageKey} />
      {manageKey.deviceIntentStepElement}
    </View>
  );
});

// The onboarding companion step: it marks the activation as coming from the onboarding.
const CompanionEntry = withEntry(function CompanionEntryScreen() {
  const companion = useLedgerSyncActivationStepViewModel({
    handleContinue: jest.fn(),
    isLedgerSyncActive: false,
    device: { deviceId: "device-1" } as Device,
    analyticsSeedConfiguration: { current: "new_seed" },
  });
  return (
    <View>
      <Text>entry screen</Text>
      <Text onPress={companion.handleSyncContinue}>sync with ledger sync</Text>
      {companion.deviceIntentStepElement}
    </View>
  );
});

async function activateFromCompanion(): Promise<RenderResult> {
  const result = render(<CompanionEntry />, {
    overrideInitialState: initialState({ hasCompletedOnboarding: false }),
  });
  await result.user.press(await screen.findByText("sync with ledger sync"));
  return result;
}

function initialState({
  ledgerSyncDie = true,
  trustchain = null,
  hasCompletedOnboarding = true,
  onboardingType = OnboardingType.restore,
  memberCredentials = MEMBER_CREDENTIALS,
}: {
  ledgerSyncDie?: boolean;
  trustchain?: typeof TRUSTCHAIN | null;
  hasCompletedOnboarding?: boolean;
  onboardingType?: OnboardingType;
  memberCredentials?: typeof MEMBER_CREDENTIALS | null;
}) {
  return withFlagOverrides(
    {
      llmWalletSync: { enabled: true, params: { environment: "STAGING", watchConfig: {} } },
      lwmLedgerSyncDie: { enabled: ledgerSyncDie },
    },
    (state: State) => ({
      ...state,
      settings: {
        ...state.settings,
        readOnlyModeEnabled: false,
        hasCompletedOnboarding,
        onboardingType,
      },
      trustchain: { ...state.trustchain, trustchain, memberCredentials },
    }),
  );
}

type RenderResult = ReturnType<typeof render>;

async function activateFromSettings(state = initialState({})): Promise<RenderResult> {
  const result = render(<SettingsEntry />, { overrideInitialState: state });
  await result.user.press(
    await screen.findByTestId("walletsync-choose-sync-method-connect-device"),
  );
  return result;
}

async function removeInstance(
  state = initialState({ trustchain: TRUSTCHAIN }),
): Promise<RenderResult> {
  const result = render(<ManageInstancesEntry />, { overrideInitialState: state });
  const instance = await screen.findByTestId(`walletSync-manage-instance-${MEMBER.id}`);
  await result.user.press(within(instance).getByText("Remove"));
  return result;
}

function loadingScreen(created: boolean) {
  return `reached ${ScreenName.WalletSyncLoading} ${JSON.stringify({ created })}`;
}

function expectNoProcessScreen() {
  expect(screen.queryByText(/reached WalletSyncActivationProcess/)).toBeNull();
  expect(screen.queryByText(/reached WalletSyncManageInstancesProcess/)).toBeNull();
}

// Waits for the device step to close, then returns the entry screen the user stayed on.
async function waitForEntryScreen() {
  await waitFor(() => expect(screen.queryByTestId("device-intent-sheet")).toBeNull());
  expectNoProcessScreen();
  return screen.getByText("entry screen");
}

// The key ring on a seed without key tree: it creates one only when it is allowed to.
async function createOnSeedWithoutTrustchain(
  _session: KeyRingSession,
  { allowTreeCreation = true }: KeyRingActivateOptions,
): Promise<KeyRingActivation> {
  if (!allowTreeCreation) throw namedError("NoTrustchainInitialized");
  return { outcome: "created", tree: TREE };
}

// The key ring waiting for the user's confirmation on the device.
function awaitConfirmationForever(
  _session: KeyRingSession,
  { callbacks }: Readonly<{ callbacks?: KeyRingDeviceCallbacks }>,
) {
  callbacks?.onStartRequestUserInteraction?.();
  return new Promise(() => {});
}

// A device call the test settles once the user closed the step.
function deviceAnswer<T>() {
  let settle: (value: T) => void = () => {};
  const promise = new Promise<T>(resolve => {
    settle = resolve;
  });
  return { promise, settle };
}

// The client wraps the v1 SDK errors: they reach the app as key ring errors.
function namedError(name: string): Error {
  const error = new Error("from the SDK");
  error.name = name;
  return toKeyRingError(error) ?? error;
}

describe("Ledger Sync device steps on DIE, opened over the entry screen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDeleteError.current = null;
  });

  describe("Ledger Sync drawers", () => {
    const LEGACY_DRAWER = "drawer-backdrop";
    const activationSheet = () =>
      screen
        .UNSAFE_getAllByType(QueuedBottomSheet)
        .find(sheet => sheet.props.testID === "wallet-sync-activation-sheet");

    it("should open the activation drawer on the Lumen sheet", async () => {
      render(<SettingsEntry />, { overrideInitialState: initialState({}) });

      expect(
        await screen.findByTestId("walletsync-choose-sync-method-connect-device"),
      ).toBeVisible();
      expect(screen.getByTestId("wallet-sync-activation-sheet-content")).toBeOnTheScreen();
      expect(screen.queryByTestId(LEGACY_DRAWER)).toBeNull();
    });

    it("should open the manage instances drawer on the Lumen sheet", async () => {
      render(<ManageInstancesEntry />, {
        overrideInitialState: initialState({ trustchain: TRUSTCHAIN }),
      });

      expect(await screen.findByTestId(`walletSync-manage-instance-${MEMBER.id}`)).toBeVisible();
      expect(screen.getByTestId("wallet-sync-manage-instances-sheet-content")).toBeOnTheScreen();
      expect(screen.queryByTestId(LEGACY_DRAWER)).toBeNull();
    });

    it("should open the manage key drawer on the Lumen sheet", async () => {
      render(<ManageKeyEntry />, {
        overrideInitialState: initialState({ trustchain: TRUSTCHAIN }),
      });

      expect(await screen.findByTestId("delete-trustchain")).toBeVisible();
      expect(screen.getByTestId("wallet-sync-manage-key-sheet-content")).toBeOnTheScreen();
      expect(screen.queryByTestId(LEGACY_DRAWER)).toBeNull();
    });

    it("should leave the drag of the QR code step to its instructions", async () => {
      const { user } = render(<SettingsEntry />, { overrideInitialState: initialState({}) });

      await user.press(await screen.findByTestId("walletsync-choose-sync-method-scan"));

      expect(await screen.findByTestId("ws-scan-camera")).toBeVisible();
      expect(activationSheet()?.props.enableContentPanningGesture).toBe(false);
      expect(screen.getByTestId("ws-qr-instructions")).toHaveProp("nestedScrollEnabled", true);
    });

    it("should title the QR code step in the sheet's sticky header and keep the side margin on its content", async () => {
      const { user } = render(<SettingsEntry />, { overrideInitialState: initialState({}) });

      await user.press(await screen.findByTestId("walletsync-choose-sync-method-scan"));
      await screen.findByTestId("ws-scan-camera");

      const sheetContent = screen.getByTestId("wallet-sync-activation-sheet-content");
      const body = screen.getByTestId("wallet-sync-activation-sheet-content-body");
      expect(sheetContent).toHaveStyle({ paddingHorizontal: 0 });
      expect(sheetContent).toHaveProp("stickyHeaderIndices", [0]);
      expect(body).toHaveStyle({ paddingHorizontal: 16 });
      const title = within(sheetContent).getByTestId("bottom-sheet-header-title");
      expect(title).toHaveTextContent("Sync Ledger Wallet apps");
      expect(within(body).queryByTestId("bottom-sheet-header-title")).toBeNull();
    });

    it("should grow the show QR code tab's instructions up into the scan tab's frame and caption room", async () => {
      const { user } = render(<SettingsEntry />, { overrideInitialState: initialState({}) });
      await user.press(await screen.findByTestId("walletsync-choose-sync-method-scan"));
      await screen.findByTestId("ws-scan-camera");
      expect(screen.getByTestId("ws-qr-caption")).toBeVisible();
      expect(screen.getByTestId("ws-qr-instructions")).toHaveStyle({ maxHeight: 220 });

      await user.press(screen.getAllByText(/show qr/i)[0]);

      expect(screen.queryByTestId("ws-qr-caption", { includeHiddenElements: true })).toBeNull();
      // 220 plus the frame's extra 8, the 24 caption row and one 24 row gap.
      expect(screen.getByTestId("ws-qr-instructions")).toHaveStyle({ maxHeight: 276 });
      const qrCode = screen.getByTestId("ws-qr-code-displayed");
      expect(qrCode).toHaveStyle({ width: 280, height: 280 });
      expect(qrCode).not.toHaveStyle({ maxHeight: 280 });
    });

    it("should lift the password lock block when the QR code step is dismissed", async () => {
      const { user, store } = render(<SettingsEntry />, {
        overrideInitialState: initialState({}),
      });
      await user.press(await screen.findByTestId("walletsync-choose-sync-method-scan"));
      await screen.findByTestId("ws-scan-camera");
      expect(store.getState().appstate.isPasswordLockBlocked).toBe(true);

      act(() => activationSheet()?.props.onClose?.());

      expect(store.getState().appstate.isPasswordLockBlocked).toBe(false);
    });

    it("should close the QR code step with the sheet's close button and restart the flow", async () => {
      const { user, store } = render(<SettingsEntry />, {
        overrideInitialState: initialState({}),
      });
      await user.press(await screen.findByTestId("walletsync-choose-sync-method-scan"));
      await screen.findByTestId("ws-scan-camera");

      await user.press(screen.getByTestId("bottom-sheet-header-close-button"));

      await waitFor(() => expect(activationSheet()?.props.isRequestingToBeOpened).toBe(false));
      expect(store.getState().appstate.isPasswordLockBlocked).toBe(false);
      expect(screen.getByText("entry screen")).toBeVisible();
    });

    it("should let the content drag the sheet outside the QR code step", async () => {
      render(<SettingsEntry />, { overrideInitialState: initialState({}) });

      expect(
        await screen.findByTestId("walletsync-choose-sync-method-connect-device"),
      ).toBeVisible();
      expect(activationSheet()?.props.enableContentPanningGesture).toBe(true);
    });

    it("should start the activation step from the manage key error", async () => {
      mockDeleteError.current = new Error("No such trustchain");
      mockActivate.mockImplementation(awaitConfirmationForever);

      const { user } = render(<ManageKeyEntry />, {
        overrideInitialState: initialState({ trustchain: TRUSTCHAIN }),
      });
      await user.press(await screen.findByText("Turn on Ledger Sync"));

      expect(await screen.findByTestId("wallet-sync-add-member-continue-on-device")).toBeVisible();
      expect(screen.getByText("entry screen")).toBeVisible();
      expectNoProcessScreen();
    });

    it.each([
      ["activation", SettingsEntry, "walletsync-choose-sync-method-connect-device"],
      ["manage instances", ManageInstancesEntry, `walletSync-manage-instance-${MEMBER.id}`],
      ["manage key", ManageKeyEntry, "delete-trustchain"],
    ])(
      "should keep the %s drawer on the legacy drawer when the flag is off",
      async (_, Entry, content) => {
        render(<Entry />, {
          overrideInitialState: initialState({ ledgerSyncDie: false, trustchain: TRUSTCHAIN }),
        });

        expect(await screen.findByTestId(content)).toBeVisible();
        expect(screen.getByTestId(LEGACY_DRAWER)).toBeOnTheScreen();
        expect(screen.queryByTestId(/^wallet-sync-.*-sheet-content$/)).toBeNull();
      },
    );
  });

  describe("activation", () => {
    it.each([
      ["created", true],
      ["joined", false],
      ["restored", false],
    ])(
      "should store the trustchain and reach the loading screen when it is %s",
      async (outcome, created) => {
        mockActivate.mockResolvedValue({ outcome, tree: TREE });

        const { store } = await activateFromSettings();

        expect(await screen.findByText(loadingScreen(created))).toBeVisible();
        expectNoProcessScreen();
        expect(store.getState().trustchain.trustchain).toEqual(TRUSTCHAIN);
        expect(mockForDeviceSession).toHaveBeenCalledWith(
          expect.objectContaining({ sessionId: "session-1" }),
        );
        expect(mockActivate).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({ allowTreeCreation: true }),
        );
        expect(treeOf(mockActivate.mock.calls[0][0])).toBeNull();
        expect(track).toHaveBeenCalledWith(AnalyticsEvents.LedgerSyncActivated, {
          flow: "Ledger Sync",
        });
      },
    );

    it("should open the device step over the entry screen", async () => {
      mockActivate.mockImplementation(awaitConfirmationForever);

      await activateFromSettings();

      expect(await screen.findByTestId("wallet-sync-add-member-continue-on-device")).toBeVisible();
      expect(screen.getByText("entry screen")).toBeVisible();
      expectNoProcessScreen();
    });

    it("should pass the current trustchain so the SDK restores it", async () => {
      mockActivate.mockResolvedValue({ outcome: "restored", tree: TREE });

      await activateFromSettings(initialState({ trustchain: TRUSTCHAIN }));

      await screen.findByText(loadingScreen(false));
      expect(treeOf(mockActivate.mock.calls[0][0])).toEqual({
        treeId: TRUSTCHAIN.rootId,
        streamPath: TRUSTCHAIN.applicationPath,
      });
    });

    it("should run from Add account and reach the loading screen", async () => {
      mockActivate.mockResolvedValue({ outcome: "created", tree: TREE });

      const { user } = render(<AddAccountEntry />, { overrideInitialState: initialState({}) });
      await user.press(await screen.findByTestId("add-accounts-modal-wallet-sync-button"));
      await user.press(await screen.findByTestId("walletsync-choose-sync-method-connect-device"));

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
      expectNoProcessScreen();
    });

    it.each([
      ["TrustchainAlreadyInitialized", /This app is already secured by this Ledger/],
      ["TrustchainAlreadyInitializedWithOtherSeed", /You can’t use this Ledger to sync/],
      ["NoTrustchainInitialized", /Sync not detected/],
      ["TrustchainNotAllowed", /Connect the same Ledger device you used for enabling Ledger Sync/],
    ])("should route %p to its existing error scene", async (errorName, title) => {
      mockActivate.mockRejectedValue(namedError(errorName));

      await activateFromSettings();

      expect(await screen.findByText(title)).toBeVisible();
      expectNoProcessScreen();
    });

    it("should route a device-unsupported error to the generic error", async () => {
      mockActivate.mockRejectedValue(new KeyRingDeviceUnsupportedError("The device needs lkrp"));

      await activateFromSettings();

      expect(await screen.findByText(/The device needs lkrp/)).toBeVisible();
      expectNoProcessScreen();
    });

    it("should route an unknown error to the generic error", async () => {
      mockActivate.mockRejectedValue(new Error("network down"));

      await activateFromSettings();

      expect(await screen.findByText(/network down/)).toBeVisible();
    });

    it("should stay on the entry screen when the error drawer is closed", async () => {
      mockActivate.mockRejectedValue(new Error("network down"));

      const { user } = await activateFromSettings();
      await screen.findByText(/network down/);
      await user.press(screen.getByTestId("modal-close-button"));

      await waitFor(() => expect(screen.queryByText(/network down/)).toBeNull());
      expect(await waitForEntryScreen()).toBeVisible();
    });

    it("should show the unbacked error when an onboarding syncs with Ledger Sync on a seed without trustchain", async () => {
      mockActivate.mockImplementation(createOnSeedWithoutTrustchain);

      const { store } = await activateFromSettings(
        initialState({ hasCompletedOnboarding: false, onboardingType: OnboardingType.walletSync }),
      );

      expect(await screen.findByText(/Sync not detected/)).toBeVisible();
      expect(store.getState().trustchain.trustchain).toBeNull();
    });

    it("should create the trustchain on a seed without trustchain once the onboarding is completed", async () => {
      mockActivate.mockImplementation(createOnSeedWithoutTrustchain);

      const { store } = await activateFromSettings(
        initialState({ onboardingType: OnboardingType.walletSync }),
      );

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
      expect(store.getState().trustchain.trustchain).toEqual(TRUSTCHAIN);
    });

    it("should track the rejection on the device, then succeed on retry", async () => {
      mockActivate
        .mockRejectedValueOnce(new UserRefusedOnDevice())
        .mockResolvedValueOnce({ outcome: "created", tree: TREE });

      const { user } = await activateFromSettings();

      expect(await screen.findByText(/Operation rejected on Ledger device/)).toBeVisible();
      expect(track).toHaveBeenCalledWith(AnalyticsEvents.LedgerSyncRejectedOnDevice, {
        page: "Ledger Sync",
        modelId: "stax",
        connectionType: CONNECTION_TYPES.BLE,
      });

      await user.press(screen.getByTestId("wallet-sync-add-member-retry"));

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
      expect(mockActivate).toHaveBeenCalledTimes(2);
    });

    it("should stay on the entry screen when the rejection is closed", async () => {
      mockActivate.mockRejectedValue(new UserRefusedOnDevice());

      const { user } = await activateFromSettings();
      await user.press(await screen.findByTestId("wallet-sync-add-member-close"));

      expect(await waitForEntryScreen()).toBeVisible();
    });

    it("should drop the onboarding marker when the companion step is closed without activating", async () => {
      mockActivate.mockRejectedValue(new UserRefusedOnDevice());

      const { store, user } = await activateFromCompanion();
      expect(store.getState().settings.fromLedgerSyncOnboarding).toBe(true);
      await user.press(await screen.findByTestId("wallet-sync-add-member-close"));

      expect(await waitForEntryScreen()).toBeVisible();
      expect(store.getState().settings.fromLedgerSyncOnboarding).toBe(false);
    });

    it("should keep the onboarding marker when the companion step activates", async () => {
      mockActivate.mockResolvedValue({ outcome: "created", tree: TREE });

      const { store } = await activateFromCompanion();

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
      expect(store.getState().settings.fromLedgerSyncOnboarding).toBe(true);
    });

    it("should run again when Retry closes the unbacked error", async () => {
      mockActivate
        .mockRejectedValueOnce(namedError("NoTrustchainInitialized"))
        .mockResolvedValueOnce({ outcome: "created", tree: TREE });

      const { user } = await activateFromSettings();
      await user.press(await screen.findByText("Try again"));

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
      expect(mockActivate).toHaveBeenCalledTimes(2);
    });

    it("should keep the delete success screen after deleting the key from the other seed error", async () => {
      mockActivate.mockRejectedValue(namedError("TrustchainAlreadyInitializedWithOtherSeed"));

      const { user } = await activateFromSettings();
      await user.press(await screen.findByText("Delete my encryption key"));
      await user.press(await screen.findByTestId("delete-trustchain"));

      const deleteSuccess = `reached ${ScreenName.WalletSyncManageKeyDeleteSuccess} {}`;
      expect(await screen.findByText(deleteSuccess)).toBeVisible();
      await act(async () => {});
      expect(screen.getByText(deleteSuccess)).toBeVisible();
    });

    it("should start the activation once the member credentials are created", async () => {
      mockActivate.mockResolvedValue({ outcome: "created", tree: TREE });

      const { store } = await activateFromSettings(initialState({ memberCredentials: null }));

      expect(mockActivate).not.toHaveBeenCalled();
      const memberKey = await streamClient.createMemberKey();
      act(() => {
        store.dispatch(commitKeyRingMemberKey(memberKey));
      });

      expect(await screen.findByText(loadingScreen(true))).toBeVisible();
    });

    it("should store a result that arrives after the step closed, without navigating", async () => {
      const answer = deviceAnswer<KeyRingActivation>();
      mockActivate.mockReturnValue(answer.promise);

      const { store } = await activateFromSettings();
      await screen.findByTestId("device-intent-sheet");
      pressBack();
      await waitForEntryScreen();

      await act(async () => {
        answer.settle({ outcome: "created", tree: TREE });
      });

      await waitFor(() => expect(store.getState().trustchain.trustchain).toEqual(TRUSTCHAIN));
      expect(screen.getByText("entry screen")).toBeVisible();
      expect(screen.queryByText(/reached WalletSyncLoading/)).toBeNull();
    });

    it("should store both results of a disconnected run and its retry but track one activation", async () => {
      const answer = deviceAnswer<KeyRingActivation>();
      mockActivate.mockReturnValue(answer.promise);

      const { store } = await activateFromSettings();
      await screen.findByTestId("device-intent-sheet");
      act(() => mockMountedIntent.current?.onResult?.({ outcome: "created", tree: TREE }));
      await act(async () => {
        answer.settle({ outcome: "restored", tree: ROTATED_TREE });
      });

      expect(await screen.findByText(loadingScreen(false))).toBeVisible();
      expect(store.getState().trustchain.trustchain).toEqual(ROTATED_TRUSTCHAIN);
      expect(
        jest
          .mocked(track)
          .mock.calls.filter(([event]) => event === AnalyticsEvents.LedgerSyncActivated),
      ).toHaveLength(1);
    });

    it("should drop a result that arrives after Ledger Sync was reset", async () => {
      const answer = deviceAnswer<KeyRingActivation>();
      mockActivate.mockReturnValue(answer.promise);

      const { store } = await activateFromSettings();
      await screen.findByTestId("device-intent-sheet");
      pressBack();
      await waitForEntryScreen();
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        answer.settle({ outcome: "created", tree: TREE });
      });

      expect(store.getState().trustchain.trustchain).toBeNull();
      expect(track).not.toHaveBeenCalledWith(
        AnalyticsEvents.LedgerSyncActivated,
        expect.anything(),
      );
      expect(screen.getByText("entry screen")).toBeVisible();
      expect(screen.queryByText(/reached WalletSyncLoading/)).toBeNull();
    });

    it("should navigate to the activation screen when the flag is off", async () => {
      await activateFromSettings(initialState({ ledgerSyncDie: false }));

      expect(
        await screen.findByText(`reached ${ScreenName.WalletSyncActivationProcess} {}`),
      ).toBeVisible();
      expect(mockActivate).not.toHaveBeenCalled();
    });
  });

  describe("Android Back", () => {
    it("should close the open Ledger Sync drawer and stay on the entry screen", async () => {
      render(<ManageInstancesEntry />, {
        overrideInitialState: initialState({ trustchain: TRUSTCHAIN }),
      });
      await screen.findByTestId(`walletSync-manage-instance-${MEMBER.id}`);

      jest.mocked(track).mockClear();

      pressBack();

      await waitFor(() =>
        expect(track).toHaveBeenCalledWith(
          "button_clicked",
          expect.objectContaining({ button: "Close" }),
        ),
      );
      expect(track).toHaveBeenCalledTimes(1);
      expect(screen.getByText("entry screen")).toBeVisible();
    });

    it("should close the activation drawer on the sync method step reached from the activation step", async () => {
      const { user } = render(<ActivationEntry />, { overrideInitialState: initialState({}) });
      await user.press(await screen.findByText("I already turned it on"));
      await screen.findByTestId("walletsync-choose-sync-method-connect-device");

      pressBack();

      await waitFor(() =>
        expect(
          screen
            .UNSAFE_getAllByType(QueuedBottomSheet)
            .find(sheet => sheet.props.testID === "wallet-sync-activation-sheet")?.props
            .isRequestingToBeOpened,
        ).toBe(false),
      );
      expect(screen.getByText("entry screen")).toBeVisible();
    });

    it("should close the device step when it is dismissable", async () => {
      mockActivate.mockRejectedValue(new UserRefusedOnDevice());

      await activateFromSettings();
      await screen.findByTestId("wallet-sync-add-member-rejected");

      pressBack();

      expect(await waitForEntryScreen()).toBeVisible();
    });

    it("should be ignored while the device confirmation locks the step", async () => {
      mockActivate.mockImplementation(awaitConfirmationForever);

      const { store } = await activateFromSettings();
      await screen.findByTestId("wallet-sync-add-member-continue-on-device");
      await waitFor(() => expect(store.getState().appstate.modalLock).toBe(true));

      pressBack();

      expect(screen.getByTestId("wallet-sync-add-member-continue-on-device")).toBeVisible();
      expect(screen.getByText("entry screen")).toBeVisible();
      expectNoProcessScreen();
    });
  });

  describe("instance removal", () => {
    it("should store the rotated trustchain and reach the deletion success", async () => {
      mockRemoveMember.mockResolvedValue(ROTATED_TREE);

      const { store } = await removeInstance();

      expect(
        await screen.findByText(
          `reached ${ScreenName.WalletSyncManageInstancesSuccess} ${JSON.stringify({ member: MEMBER })}`,
        ),
      ).toBeVisible();
      expectNoProcessScreen();
      expect(store.getState().trustchain.trustchain).toEqual(ROTATED_TRUSTCHAIN);
      expect(mockForDeviceSession).toHaveBeenCalledWith(
        expect.objectContaining({ sessionId: "session-1" }),
      );
      expect(mockRemoveMember).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ member: MEMBER }),
      );
      expect(treeOf(mockRemoveMember.mock.calls[0][0])).toEqual({
        treeId: TRUSTCHAIN.rootId,
        streamPath: TRUSTCHAIN.applicationPath,
      });
    });

    it("should store a rotated trustchain that arrives after the step closed, without navigating", async () => {
      const answer = deviceAnswer<KeyRingTreeUpdate>();
      mockRemoveMember.mockReturnValue(answer.promise);

      const { store } = await removeInstance();
      await screen.findByTestId("device-intent-sheet");
      pressBack();
      await waitForEntryScreen();

      await act(async () => {
        answer.settle(ROTATED_TREE);
      });

      await waitFor(() =>
        expect(store.getState().trustchain.trustchain).toEqual(ROTATED_TRUSTCHAIN),
      );
      expect(screen.getByText("entry screen")).toBeVisible();
      expect(screen.queryByText(/reached WalletSyncManageInstancesSuccess/)).toBeNull();
    });

    it("should drop a rotated trustchain that arrives after Ledger Sync was reset", async () => {
      const answer = deviceAnswer<KeyRingTreeUpdate>();
      mockRemoveMember.mockReturnValue(answer.promise);

      const { store } = await removeInstance();
      await screen.findByTestId("device-intent-sheet");
      pressBack();
      await waitForEntryScreen();
      act(() => {
        store.dispatch(resetKeyRingState());
      });

      await act(async () => {
        answer.settle(ROTATED_TREE);
      });

      expect(store.getState().trustchain.trustchain).toBeNull();
      expect(screen.getByText("entry screen")).toBeVisible();
      expect(screen.queryByText(/reached WalletSyncManageInstancesSuccess/)).toBeNull();
    });

    it("should stay on the entry screen when the error of a run that could not start is closed", async () => {
      const { user } = await removeInstance(initialState({ trustchain: null }));

      await user.press(await screen.findByTestId("modal-close-button"));

      await waitFor(() => expect(screen.queryByTestId("modal-close-button")).toBeNull());
      expect(await waitForEntryScreen()).toBeVisible();
      expect(mockRemoveMember).not.toHaveBeenCalled();
    });

    it("should show the unsecured error when the device may not remove the instance", async () => {
      mockRemoveMember.mockRejectedValue(namedError("TrustchainNotAllowed"));

      await removeInstance();

      expect(
        await screen.findByText(/Connect the same Ledger device you used for enabling Ledger Sync/),
      ).toBeVisible();
    });

    it("should retry the removal after a rejection on the device", async () => {
      mockRemoveMember
        .mockRejectedValueOnce(new UserRefusedOnDevice())
        .mockResolvedValueOnce(ROTATED_TREE);

      const { user } = await removeInstance();
      await user.press(await screen.findByTestId("wallet-sync-remove-member-retry"));

      expect(
        await screen.findByText(
          new RegExp(`reached ${ScreenName.WalletSyncManageInstancesSuccess}`),
        ),
      ).toBeVisible();
      expect(mockRemoveMember).toHaveBeenCalledTimes(2);
    });

    it("should navigate to the removal screen when the flag is off", async () => {
      await removeInstance(initialState({ ledgerSyncDie: false, trustchain: TRUSTCHAIN }));

      expect(
        await screen.findByText(
          `reached ${ScreenName.WalletSyncManageInstancesProcess} ${JSON.stringify({ member: MEMBER })}`,
        ),
      ).toBeVisible();
      expect(mockRemoveMember).not.toHaveBeenCalled();
    });
  });
});
