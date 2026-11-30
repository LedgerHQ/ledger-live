import React, { type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { copyToClipboard } from "@shared/clipboard";
import { createFakeSettingsDebugPort, FAKE_USER_ID } from "./__tests__/fakeSettingsDebugPort";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { useSettingsDebugViewModel } from "./useSettingsDebugViewModel";

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const mockCopyToClipboard = jest.mocked(copyToClipboard);

function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <I18nWrapper>{children}</I18nWrapper>;
}

function renderViewModel() {
  return renderHook(
    () =>
      useSettingsDebugViewModel({ port: createFakeSettingsDebugPort(), testID: "settings-debug" }),
    { wrapper: Wrapper },
  );
}

beforeEach(() => {
  mockCopyToClipboard.mockReset();
});

describe("useSettingsDebugViewModel", () => {
  it("shows one User ID row with the user id as its description", () => {
    const { result } = renderViewModel();

    expect(result.current.testID).toBe("settings-debug");
    expect(result.current.rows).toEqual([
      expect.objectContaining({
        id: "userId",
        title: "User ID",
        description: FAKE_USER_ID,
      }),
    ]);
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
