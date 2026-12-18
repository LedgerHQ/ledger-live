import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { usePerpsHandlers } from "../usePerpsHandlers";
import { handlers as perpsHandlers } from "@ledgerhq/live-common/wallet-api/Perps/server";
import { track } from "@shared/analytics";
import { UserRefusedOnDevice } from "@ledgerhq/ledger-wallet-framework/errors";
import {
  getDepositRequestId,
  settleDepositRequest,
} from "@ledgerhq/live-common/wallet-api/Perps/deposit/request";
import {
  getWithdrawRequestId,
  settleWithdrawRequest,
} from "@ledgerhq/live-common/wallet-api/Perps/withdraw/request";

jest.mock("@ledgerhq/live-common/wallet-api/Perps/server", () => ({
  handlers: jest.fn().mockReturnValue({
    "custom.perps.signActions": jest.fn(),
    "custom.perps.deposit": jest.fn(),
  }),
}));

const mockNavigate = jest.fn();
const mockRemoveBlurListener = jest.fn();
const mockRemoveFocusListener = jest.fn();
const mockAddListener = jest.fn((event: string, _listener: () => void) =>
  event === "focus" ? mockRemoveFocusListener : mockRemoveBlurListener,
);
const mockNavigation = { navigate: mockNavigate, addListener: mockAddListener };
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => mockNavigation,
}));

const getNavigationListener = (event: string) =>
  mockAddListener.mock.calls.find(([name]) => name === event)?.[1];

const mockedPerpsHandlers = jest.mocked(perpsHandlers);

// A known device: the migration opens the device list, not the read-only sheet.
const withDevice = (state: State): State => ({
  ...state,
  settings: { ...state.settings, readOnlyModeEnabled: false },
});

const renderWithFlag = () =>
  renderHook(() => usePerpsHandlers([]), {
    overrideInitialState: withFlagOverrides({
      ptxPerpsDeviceIntentSignMobile: { enabled: true },
    }),
  });

const signingExecute = () => mockedPerpsHandlers.mock.lastCall![0].uiHooks["signing.execute"];

describe("usePerpsHandlers", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should call perps handlers with signing.execute ui hook", () => {
    const accounts = [{ id: "acc-1" }] as never[];

    renderHook(() => usePerpsHandlers(accounts), { overrideInitialState: withDevice });

    expect(mockedPerpsHandlers).toHaveBeenCalledWith({
      accounts,
      uiHooks: {
        "signing.execute": expect.any(Function),
        "deposit.execute": expect.any(Function),
        "withdraw.execute": expect.any(Function),
        "migration.execute": expect.any(Function),
      },
      track,
    });
  });

  it("should navigate to PerpsSign screen when signing.execute is called", () => {
    const accounts = [{ id: "acc-1" }] as never[];
    renderHook(() => usePerpsHandlers(accounts), { overrideInitialState: withDevice });

    const signingExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["signing.execute"];
    const params = {
      appName: "Hyperliquid",
      appOptions: undefined,
      signFactory: jest.fn(),
      signOnSession: jest.fn(),
      onSuccess: jest.fn(),
      onError: jest.fn(),
      onCancel: jest.fn(),
    };

    signingExecute(params);

    expect(mockNavigate).toHaveBeenCalledWith("PerpsSign", {
      appName: "Hyperliquid",
      appOptions: undefined,
      signFactory: params.signFactory,
      onSuccess: params.onSuccess,
      onError: params.onError,
      onCancel: params.onCancel,
    });
  });

  describe("with the device intent sign flag on", () => {
    const makeSignParams = () => ({
      appName: "Hyperliquid",
      appOptions: undefined,
      signFactory: jest.fn(),
      signOnSession: jest.fn(),
      onSuccess: jest.fn(),
      onError: jest.fn(),
      onCancel: jest.fn(),
    });
    const signParams = makeSignParams();

    it("should keep the request for the drawer instead of navigating", () => {
      const { result } = renderWithFlag();

      act(() => signingExecute()(signParams));

      expect(mockNavigate).not.toHaveBeenCalled();
      expect(result.current.signRequest).toEqual({
        id: 1,
        request: signParams,
        isClosing: false,
      });
    });

    it("should hand a newer request a new id", () => {
      const { result } = renderWithFlag();

      act(() => signingExecute()(signParams));
      act(() => signingExecute()(signParams));

      expect(result.current.signRequest?.id).toBe(2);
    });

    it("should mark only the matching request as closing without unmounting it", () => {
      const first = makeSignParams();
      const { result } = renderWithFlag();
      act(() => signingExecute()(first));

      act(() => result.current.closeSignRequest(999));
      expect(result.current.signRequest?.isClosing).toBe(false);

      act(() => result.current.closeSignRequest(1));
      expect(result.current.signRequest).toEqual({
        id: 1,
        request: first,
        isClosing: true,
      });

      act(() => signingExecute()(makeSignParams()));
      expect(first.onCancel).not.toHaveBeenCalled();
    });

    it("should clear only the request it is asked to clear", () => {
      const { result } = renderWithFlag();
      act(() => signingExecute()(signParams));
      act(() => signingExecute()(signParams));

      act(() => result.current.clearSignRequest(1));
      expect(result.current.signRequest?.id).toBe(2);

      act(() => result.current.clearSignRequest(2));
      expect(result.current.signRequest).toBeNull();
    });

    it("should cancel a request replaced before the drawer renders it", () => {
      const first = makeSignParams();
      const second = makeSignParams();
      const { result } = renderWithFlag();

      act(() => {
        signingExecute()(first);
        signingExecute()(second);
      });

      expect(first.onCancel).toHaveBeenCalledTimes(1);
      expect(second.onCancel).not.toHaveBeenCalled();
      expect(result.current.signRequest).toEqual({
        id: 2,
        request: second,
        isClosing: false,
      });
    });

    it("should not cancel a request that was answered before the next one", () => {
      const first = makeSignParams();
      const { result } = renderWithFlag();
      act(() => signingExecute()(first));

      act(() => {
        result.current.clearSignRequest(1);
        signingExecute()(makeSignParams());
      });

      expect(first.onCancel).not.toHaveBeenCalled();
    });

    it("should not reuse an id when a request is cleared and the next one arrives in one batch", () => {
      const { result } = renderWithFlag();
      act(() => signingExecute()(makeSignParams()));

      act(() => {
        result.current.clearSignRequest(1);
        signingExecute()(makeSignParams());
      });

      expect(result.current.signRequest?.id).toBe(2);
    });

    it("should cancel the pending request and mark it closing when navigation blurs", () => {
      const pending = makeSignParams();
      const { result } = renderWithFlag();
      act(() => signingExecute()(pending));

      const onBlur = getNavigationListener("blur");
      expect(onBlur).toBeDefined();
      act(() => onBlur!());

      expect(pending.onCancel).toHaveBeenCalledTimes(1);
      expect(result.current.signRequest).toEqual({
        id: 1,
        request: pending,
        isClosing: true,
      });
    });

    it("should cancel the pending request on unmount", () => {
      const pending = makeSignParams();
      const { unmount } = renderWithFlag();
      act(() => signingExecute()(pending));

      unmount();

      expect(pending.onCancel).toHaveBeenCalledTimes(1);
      expect(mockRemoveBlurListener).toHaveBeenCalled();
    });
  });

  it("should navigate to the deposit form and resolve once the deposit settles", async () => {
    const accounts = [{ id: "acc-1" }] as never[];
    const receiverAccount = { id: "receiver-1", name: "HL Account" } as never;

    renderHook(() => usePerpsHandlers(accounts), { overrideInitialState: withDevice });

    const depositExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["deposit.execute"];
    const request = depositExecute?.({ receiverAccount });
    settleDepositRequest(getDepositRequestId(), { swapId: "swap-1" });

    expect(mockNavigate).toHaveBeenCalledWith("PerpsDeposit", { receiverAccount });
    await expect(request).resolves.toEqual({ swapId: "swap-1" });
  });

  it("should reject an in-flight deposit when the live app unmounts", async () => {
    const accounts = [{ id: "acc-1" }] as never[];
    const receiverAccount = { id: "receiver-1", name: "HL Account" } as never;

    const { unmount } = renderHook(() => usePerpsHandlers(accounts), {
      overrideInitialState: withDevice,
    });

    const depositExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["deposit.execute"];
    const request = depositExecute?.({ receiverAccount });
    unmount();

    await expect(request).rejects.toBeInstanceOf(UserRefusedOnDevice);
  });

  it("should open the withdraw screen and resolve once the withdrawal settles", async () => {
    const accounts = [{ id: "acc-1" }] as never[];
    const params = { sourceAccount: { id: "hl-1" } } as never;
    renderHook(() => usePerpsHandlers(accounts), { overrideInitialState: withDevice });

    const withdrawExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["withdraw.execute"];
    const request = withdrawExecute?.(params);
    settleWithdrawRequest(getWithdrawRequestId(), { swapId: "swap-1" });

    expect(mockNavigate).toHaveBeenCalledWith("PerpsWithdraw", params);
    await expect(request).resolves.toEqual({ swapId: "swap-1" });
  });

  it("should reject an in-flight withdrawal when the live app unmounts", async () => {
    const accounts = [{ id: "acc-1" }] as never[];
    const { unmount } = renderHook(() => usePerpsHandlers(accounts), {
      overrideInitialState: withDevice,
    });

    const withdrawExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["withdraw.execute"];
    const request = withdrawExecute?.({ sourceAccount: { id: "hl-1" } } as never);
    unmount();

    await expect(request).rejects.toBeInstanceOf(UserRefusedOnDevice);
  });

  describe("migration.execute", () => {
    const hypercoreAccount = { id: "hc-1", type: "Account" } as never;

    const startMigration = () => {
      const view = renderHook(() => usePerpsHandlers([]), { overrideInitialState: withDevice });
      const migrationExecute = mockedPerpsHandlers.mock.calls[0][0].uiHooks["migration.execute"];
      const request = migrationExecute?.();
      const [navigator, { params: flowParams }] = mockNavigate.mock.calls.at(-1);
      return { ...view, migrationExecute, request, navigator, flowParams };
    };

    it("should open the inline Hyperliquid add account flow", () => {
      const { request, navigator, flowParams } = startMigration();
      request?.catch(() => {});

      expect(navigator).toBe("DeviceSelection");
      expect(flowParams).toEqual(
        expect.objectContaining({
          currency: expect.objectContaining({ id: "hypercore" }),
          context: "addAccounts",
          inline: true,
          navigationDepth: 2,
        }),
      );
    });

    it("should resolve with every account the user added", async () => {
      const { request, flowParams } = startMigration();
      const otherAccount = { id: "hc-2", type: "Account" };

      flowParams.onSuccess({ scannedAccounts: [], selected: [hypercoreAccount, otherAccount] });

      await expect(request).resolves.toEqual([hypercoreAccount, otherAccount]);
    });

    it("should reject when the user closes the add account flow", async () => {
      const { request, flowParams } = startMigration();

      flowParams.onCloseNavigation();

      await expect(request).rejects.toBeInstanceOf(UserRefusedOnDevice);
    });

    it("should reject when the user comes back to Perps without adding an account", async () => {
      const { request } = startMigration();

      const onFocus = getNavigationListener("focus");
      expect(onFocus).toBeDefined();
      // React Navigation hands the listener an event object.
      (onFocus as (e: unknown) => void)({ type: "focus" });

      await expect(request).rejects.toBeInstanceOf(UserRefusedOnDevice);
    });

    it("should fail with the last add account error when the user comes back to Perps", async () => {
      const { request, flowParams } = startMigration();
      const lockedDevice = new Error("LockedDeviceError");

      flowParams.onError(new Error("DisconnectedDevice"));
      flowParams.onError(lockedDevice);
      getNavigationListener("focus")!();

      await expect(request).rejects.toBe(lockedDevice);
    });

    it("should fail with the add account error when the user closes the flow", async () => {
      const { request, flowParams } = startMigration();
      const lockedDevice = new Error("LockedDeviceError");

      flowParams.onError(lockedDevice);
      flowParams.onCloseNavigation();

      await expect(request).rejects.toBe(lockedDevice);
    });

    it("should fail with the add account error when the live app unmounts", async () => {
      const { request, flowParams, unmount } = startMigration();
      const lockedDevice = new Error("LockedDeviceError");

      flowParams.onError(lockedDevice);
      unmount();

      await expect(request).rejects.toBe(lockedDevice);
    });

    it("should resolve when the user retries after an add account error", async () => {
      const { request, flowParams } = startMigration();

      flowParams.onError(new Error("LockedDeviceError"));
      flowParams.onSuccess({ scannedAccounts: [], selected: [hypercoreAccount] });
      getNavigationListener("focus")!();

      await expect(request).resolves.toEqual([hypercoreAccount]);
    });

    it("should stay a success when Perps regains focus after the accounts are added", async () => {
      const { request, flowParams } = startMigration();

      flowParams.onSuccess({ scannedAccounts: [], selected: [hypercoreAccount] });
      getNavigationListener("focus")!();

      await expect(request).resolves.toEqual([hypercoreAccount]);
    });

    it("should ignore callbacks from an abandoned attempt", async () => {
      const { request: first, flowParams: firstParams, migrationExecute } = startMigration();
      getNavigationListener("focus")!();
      await expect(first).rejects.toBeInstanceOf(UserRefusedOnDevice);

      const second = migrationExecute?.();
      const [, { params: secondParams }] = mockNavigate.mock.calls.at(-1);
      firstParams.onSuccess({ scannedAccounts: [], selected: [hypercoreAccount] });
      firstParams.onCloseNavigation();
      secondParams.onSuccess({ scannedAccounts: [], selected: [{ id: "hc-2" }] });

      await expect(second).resolves.toEqual([{ id: "hc-2" }]);
    });

    it("should reject an in-flight migration when the live app unmounts", async () => {
      const { request, unmount } = startMigration();

      unmount();

      await expect(request).rejects.toBeInstanceOf(UserRefusedOnDevice);
      expect(mockRemoveFocusListener).toHaveBeenCalled();
    });
  });
});
