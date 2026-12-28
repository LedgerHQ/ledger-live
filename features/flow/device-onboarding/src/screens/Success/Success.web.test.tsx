import React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nTestProvider } from "@shared/i18n/testing";
import { unseededSuccessKaraokeTestIds } from "../../testIds";
import { SuccessScreen } from "./Success";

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
  const onFinish = jest.fn();
  render(
    <I18nTestProvider>
      <SuccessScreen onFinish={onFinish} />
    </I18nTestProvider>,
  );
  return { onFinish };
}

describe("SuccessScreen (web)", () => {
  it("should advance automatically and show the action with the last phrase", () => {
    renderSuccess();

    expect(screen.getByTestId(unseededSuccessKaraokeTestIds.screen)).toBeVisible();
    expect(screen.getByText("deviceOnboarding.karaoke.success.ready")).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "deviceOnboarding.karaoke.success.cta" }),
    ).toBeNull();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getByText("deviceOnboarding.karaoke.success.walletReady")).toBeVisible();
    expect(
      screen.getByRole("button", { name: "deviceOnboarding.karaoke.success.cta" }),
    ).toBeVisible();
  });

  it("should finish on the button only, not when the last phrase has been shown", async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const { onFinish } = renderSuccess();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));

    expect(onFinish).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "deviceOnboarding.karaoke.success.cta" }));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should have no close and no back button", () => {
    renderSuccess();
    expect(screen.getByRole("button")).toHaveAccessibleName(
      "deviceOnboarding.karaoke.clickToContinue",
    );

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getByRole("button")).toHaveAccessibleName("deviceOnboarding.karaoke.success.cta");
  });
});
