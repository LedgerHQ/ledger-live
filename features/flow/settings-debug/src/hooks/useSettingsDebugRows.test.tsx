import { act, renderHook } from "@testing-library/react";
import { copyToClipboard } from "@shared/clipboard";
import { createFakeSettingsDebugPort, FAKE_USER_ID } from "../testing/fakeSettingsDebugPort";
import { I18nWrapper } from "../testing/i18nWrapper";
import { useSettingsDebugRows } from "./useSettingsDebugRows";
import type { SettingsDebugPort } from "../ports";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

function renderViewModel(port: SettingsDebugPort = createFakeSettingsDebugPort()) {
  return renderHook(() => useSettingsDebugRows(port), { wrapper: I18nWrapper });
}

beforeEach(() => {
  mockCopyToClipboard.mockReset();
});

describe("useSettingsDebugRows", () => {
  it("shows the User ID row, then the toggle rows", () => {
    const { result } = renderViewModel();

    expect(result.current).toEqual([
      expect.objectContaining({
        id: "userId",
        title: "User ID",
        description: FAKE_USER_ID,
      }),
      expect.objectContaining({
        id: "analyticsConsole",
        title: "Allow analytics console",
        description: "Display and allow opening analytics console.",
        testID: "settings-debug-analytics-console",
      }),
      expect.objectContaining({
        id: "themeToggle",
        title: "Theme toggle",
        description: "Display a floating overlay to quickly switch themes.",
        testID: "settings-debug-theme-toggle",
      }),
      expect.objectContaining({
        id: "recoverDeeplinks",
        title: "Ledger Recover deeplinks environment",
        description:
          'Enable the production mode of the Legacy Recover Feature Flag to have access to prod deeplinks, in dev or staging builds (current env is "protect-simu")',
        testID: "settings-debug-recover-deeplinks",
      }),
      expect.objectContaining({ id: "forceProvider" }),
      expect.objectContaining({ id: "eip1559MinimumFeesGate" }),
      expect.objectContaining({ id: "eip1559PriorityFeeLowerGate" }),
      expect.objectContaining({ id: "eip1559BaseFeeMultiplier" }),
      expect.objectContaining({ id: "networkLogs" }),
      expect.objectContaining({
        id: "mockServerTransport",
        title: "Mock server transport",
        description: "Connect to a device mock server instead of a physical device.",
        testID: "settings-debug-mock-server-transport",
      }),
      expect.objectContaining({
        id: "restoreSettings",
        title: "Restore all settings to their default values",
        tag: { label: "Erases data", appearance: "warning" },
      }),
      expect.objectContaining({
        id: "forgetDevices",
        title: "Forget all seed devices",
        tag: { label: "Erases data", appearance: "warning" },
      }),
    ]);
  });

  it("hides the Recover deeplinks row when the app has no Recover feature flag", () => {
    const { result } = renderViewModel(
      createFakeSettingsDebugPort({ recoverDeeplinks: undefined }),
    );

    expect(result.current.map(({ id }) => id)).toEqual([
      "userId",
      "analyticsConsole",
      "themeToggle",
      "forceProvider",
      "eip1559MinimumFeesGate",
      "eip1559PriorityFeeLowerGate",
      "eip1559BaseFeeMultiplier",
      "networkLogs",
      "mockServerTransport",
      "restoreSettings",
      "forgetDevices",
    ]);
  });

  it("hides the mock server transport row when the app has no such transport", () => {
    const { result } = renderViewModel(
      createFakeSettingsDebugPort({ mockServerTransport: undefined }),
    );

    expect(result.current.map(({ id }) => id)).not.toContain("mockServerTransport");
  });

  it.each([true, false])(
    "reflects the mock server transport being %s in its switch, and writes the opposite through the port",
    enabled => {
      const port = createFakeSettingsDebugPort({ mockServerTransport: enabled });
      const { result } = renderViewModel(port);
      const trailing = result.current.find(({ id }) => id === "mockServerTransport")?.trailing;

      expect(trailing).toEqual(expect.objectContaining({ type: "toggle", value: enabled }));
      if (trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
      act(() => {
        trailing.onToggle(!enabled);
      });
      expect(port.setValue).toHaveBeenCalledWith({ key: "mockServerTransport", value: !enabled });
    },
  );

  it("hides the JS thread monitor row when the app has no such monitor", () => {
    const { result } = renderViewModel();

    expect(result.current.map(({ id }) => id)).not.toContain("jsThreadMonitor");
  });

  it.each([true, false])(
    "reflects the JS thread monitor being %s in its switch, and writes the opposite through the port",
    enabled => {
      const port = createFakeSettingsDebugPort({ jsThreadMonitor: enabled });
      const { result } = renderViewModel(port);
      const row = result.current.find(({ id }) => id === "jsThreadMonitor");

      expect(row).toEqual(
        expect.objectContaining({
          title: "JS thread monitor",
          description:
            "Toggle JS thread stall monitor overlay, showing thread responsiveness metrics.",
          testID: "settings-debug-js-thread-monitor",
          trailing: expect.objectContaining({ type: "toggle", value: enabled }),
        }),
      );
      if (row?.trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
      const { onToggle } = row.trailing;
      act(() => {
        onToggle(!enabled);
      });
      expect(port.setValue).toHaveBeenCalledWith({ key: "jsThreadMonitor", value: !enabled });
    },
  );

  it("says the environment is not set when the Recover flag has no protectId", () => {
    const { result } = renderViewModel(
      createFakeSettingsDebugPort({ recoverDeeplinks: { id: undefined, isProd: false } }),
    );

    expect(result.current[3].description).toContain('(current env is "not set")');
  });

  it.each([true, false])(
    "reflects the production deeplinks being %s in the Recover switch, and writes the opposite through the port",
    isProd => {
      const port = createFakeSettingsDebugPort({
        recoverDeeplinks: { id: "protect-prod", isProd },
      });
      const { result } = renderViewModel(port);
      const trailing = result.current[3].trailing;

      expect(trailing).toEqual(expect.objectContaining({ type: "toggle", value: isProd }));
      if (trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
      act(() => {
        trailing.onToggle(!isProd);
      });
      expect(port.setValue).toHaveBeenCalledWith({ key: "recoverDeeplinks", value: !isProd });
    },
  );

  it.each([
    ["analyticsConsole", 1],
    ["themeToggle", 2],
  ] as const)(
    "reflects the %s value in its switch, and writes it through the port",
    (key, index) => {
      const port = createFakeSettingsDebugPort({ [key]: true });
      const { result } = renderViewModel(port);
      const trailing = result.current[index].trailing;

      expect(trailing).toEqual(expect.objectContaining({ type: "toggle", value: true }));
      if (trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
      act(() => {
        trailing.onToggle(false);
      });
      expect(port.setValue).toHaveBeenCalledWith({ key, value: false });
    },
  );

  it("hides the onboarding state rows when the app has no such actions", () => {
    const { result } = renderViewModel();

    expect(result.current.map(({ id }) => id)).not.toEqual(
      expect.arrayContaining(["resetOnboardingState", "skipOnboarding"]),
    );
  });

  it("shows the onboarding state rows after the User ID, reset tagged as erasing data", () => {
    const { result } = renderViewModel({
      ...createFakeSettingsDebugPort(),
      resetOnboardingState: jest.fn(),
      skipOnboarding: jest.fn(),
    });

    expect(result.current.slice(1, 3)).toEqual([
      expect.objectContaining({
        id: "resetOnboardingState",
        title: "Reset onboarding state",
        description: "Sets the app as if the onboarding was never completed",
        tag: { label: "Erases data", appearance: "warning" },
        testID: "settings-debug-reset-onboarding-state",
      }),
      expect.objectContaining({
        id: "skipOnboarding",
        title: "Skip onboarding",
        description: "Sets the app as if the onboarding has been completed",
        testID: "settings-debug-skip-onboarding",
      }),
    ]);
  });

  it.each(["resetOnboardingState", "skipOnboarding"] as const)(
    "runs %s when its row is selected",
    id => {
      const action = jest.fn();
      const { result } = renderViewModel({ ...createFakeSettingsDebugPort(), [id]: action });

      act(() => {
        result.current.find(row => row.id === id)?.onSelect?.();
      });

      expect(action).toHaveBeenCalledTimes(1);
    },
  );

  it("copies the user id when the row is selected", async () => {
    mockCopyToClipboard.mockResolvedValue(true);
    const { result } = renderViewModel();

    await act(async () => {
      result.current[0].onSelect?.();
    });

    expect(mockCopyToClipboard).toHaveBeenCalledWith(FAKE_USER_ID);
  });

  it("shows Copied for two seconds, then the user id again", async () => {
    jest.useFakeTimers();
    try {
      mockCopyToClipboard.mockResolvedValue(true);
      const { result } = renderViewModel();

      await act(async () => {
        result.current[0].onSelect?.();
      });
      expect(result.current[0].description).toBe("Copied");

      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(result.current[0].description).toBe(FAKE_USER_ID);
    } finally {
      jest.useRealTimers();
    }
  });

  it("keeps the user id when the clipboard refuses the copy", async () => {
    mockCopyToClipboard.mockResolvedValue(false);
    const { result } = renderViewModel();

    await act(async () => {
      result.current[0].onSelect?.();
    });

    expect(result.current[0].description).toBe(FAKE_USER_ID);
  });

  it("shows and toggles the Hide Developer mode banner row when defined", () => {
    const setValue = jest.fn();
    const { result } = renderViewModel({
      ...createFakeSettingsDebugPort({ hideExperimentalHeader: false }),
      setValue,
    });

    const row = result.current.find(r => r.id === "hideExperimentalHeader");
    const trailing = row?.trailing;
    expect(trailing).toEqual(expect.objectContaining({ type: "toggle", value: false }));

    if (trailing?.type === "toggle") {
      act(() => trailing.onToggle(true));
    }

    expect(setValue).toHaveBeenCalledWith({ key: "hideExperimentalHeader", value: true });
  });
});
