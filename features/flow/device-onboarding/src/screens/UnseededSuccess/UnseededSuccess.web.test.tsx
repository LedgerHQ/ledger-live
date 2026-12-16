import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nTestProvider } from "@shared/i18n/testing";
import { unseededSuccessKaraokeTestIds } from "../../testIds";
import { UnseededSuccessScreen } from "./UnseededSuccess";

const PHRASE_READING_MS = 2200;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function renderSuccess() {
  const onDone = jest.fn();
  render(
    <I18nTestProvider>
      <UnseededSuccessScreen onDone={onDone} />
    </I18nTestProvider>,
  );
  return { onDone };
}

describe("UnseededSuccessScreen (web)", () => {
  it("should advance automatically and show the action with the last phrase", () => {
    renderSuccess();

    expect(screen.getByTestId(unseededSuccessKaraokeTestIds.screen)).toBeVisible();
    expect(screen.getByText("deviceOnboarding.karaoke.success.allSet")).toBeVisible();
    expect(screen.queryByTestId(unseededSuccessKaraokeTestIds.action)).toBeNull();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getByText("deviceOnboarding.karaoke.success.timeToExplore")).toBeVisible();
    expect(screen.getByTestId(unseededSuccessKaraokeTestIds.action)).toHaveAccessibleName(
      "deviceOnboarding.karaoke.success.cta",
    );
  });

  it("should finish on the button only, not when the last phrase has been shown", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { onDone } = renderSuccess();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));

    expect(onDone).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "deviceOnboarding.karaoke.success.cta" }));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
