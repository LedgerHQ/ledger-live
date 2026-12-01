import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { copyToClipboard } from "@shared/clipboard";
import { createFakeSettingsDebugPort, FAKE_USER_ID } from "./__tests__/fakeSettingsDebugPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { useSettingsDebugViewModel } from "./useSettingsDebugViewModel";
import type { SettingsDebugPort } from "./ports";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <I18nWrapper>{children}</I18nWrapper>;
}

function renderViewModel(port: SettingsDebugPort = createFakeSettingsDebugPort()) {
  return renderHook(() => useSettingsDebugViewModel({ port, testID: "settings-debug" }), {
    wrapper: Wrapper,
  });
}

beforeEach(() => {
  mockCopyToClipboard.mockReset();
});

describe("useSettingsDebugViewModel", () => {
  it("shows the User ID row, then the two toggle rows", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-debug");
    expect(result.current.rows).toEqual([
      expect.objectContaining({
        id: "userId",
        title: "User ID",
        description: FAKE_USER_ID,
      }),
      expect.objectContaining({
        id: "analyticsConsole",
        title: "Allow Analytics Console",
        description: "Display and allow opening analytics console.",
        testID: "settings-debug-analytics-console",
      }),
      expect.objectContaining({
        id: "themeToggle",
        title: "Theme Toggle",
        description: "Display a floating overlay to quickly switch themes.",
        testID: "settings-debug-theme-toggle",
      }),
    ]);
  });

  it("reflects the analytics console and theme toggle values in the switches", () => {
    const { result } = renderViewModel(
      createFakeSettingsDebugPort({ analyticsConsole: true, themeToggle: false }),
    );

    expect(result.current.rows[1].trailing).toEqual(
      expect.objectContaining({ type: "toggle", value: true }),
    );
    expect(result.current.rows[2].trailing).toEqual(
      expect.objectContaining({ type: "toggle", value: false }),
    );
  });

  it("sets the analytics console through the port when its switch toggles", () => {
    const port = createFakeSettingsDebugPort();
    const { result } = renderViewModel(port);
    const trailing = result.current.rows[1].trailing;

    if (trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
    act(() => {
      trailing.onToggle(true);
    });

    expect(port.setValue).toHaveBeenCalledWith({ key: "analyticsConsole", value: true });
  });

  it("sets the theme toggle through the port when its switch toggles", () => {
    const port = createFakeSettingsDebugPort();
    const { result } = renderViewModel(port);
    const trailing = result.current.rows[2].trailing;

    if (trailing?.type !== "toggle") throw new Error("expected a toggle trailing");
    act(() => {
      trailing.onToggle(false);
    });

    expect(port.setValue).toHaveBeenCalledWith({ key: "themeToggle", value: false });
  });

  it("copies the user id when the row is selected", async () => {
    mockCopyToClipboard.mockResolvedValue(true);
    const { result } = renderViewModel();

    await act(async () => {
      result.current.rows[0].onSelect?.();
    });

    expect(mockCopyToClipboard).toHaveBeenCalledWith(FAKE_USER_ID);
  });

  it("shows Copied for two seconds, then the user id again", async () => {
    jest.useFakeTimers();
    try {
      mockCopyToClipboard.mockResolvedValue(true);
      const { result } = renderViewModel();

      await act(async () => {
        result.current.rows[0].onSelect?.();
      });
      expect(result.current.rows[0].description).toBe("Copied");

      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(result.current.rows[0].description).toBe(FAKE_USER_ID);
    } finally {
      jest.useRealTimers();
    }
  });

  it("keeps the user id when the clipboard refuses the copy", async () => {
    mockCopyToClipboard.mockResolvedValue(false);
    const { result } = renderViewModel();

    await act(async () => {
      result.current.rows[0].onSelect?.();
    });

    expect(result.current.rows[0].description).toBe(FAKE_USER_ID);
  });
});
