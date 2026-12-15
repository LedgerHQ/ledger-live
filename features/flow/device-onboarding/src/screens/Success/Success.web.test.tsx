import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { successKaraokeTestIds } from "../../testIds";
import { SuccessScreen } from "./Success";

const PHRASE_READING_MS = 2200;

const copy = {
  deviceOnboarding: {
    karaoke: {
      clickToContinue: "Click to continue",
      success: {
        ready: "You’re all set.",
        walletReady: "Your wallet is ready.",
        cta: "Explore now",
      },
    },
  },
};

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
    <I18nTestProvider resources={{ en: { translation: copy } }}>
      <SuccessScreen onFinish={onFinish} />
    </I18nTestProvider>,
  );
  return { onFinish };
}

describe("SuccessScreen (web)", () => {
  it("should show its phrases on their own, then the Explore now button with the last one", () => {
    renderSuccess();

    expect(screen.getByTestId(successKaraokeTestIds.screen)).toBeInTheDocument();
    expect(screen.getByText("You’re all set.")).toBeInTheDocument();
    expect(screen.queryByTestId(successKaraokeTestIds.action)).toBeNull();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getByText("Your wallet is ready.")).toBeInTheDocument();
    expect(screen.getByTestId(successKaraokeTestIds.action)).toHaveTextContent("Explore now");
  });

  it("should finish on the button only, not when the last phrase has been shown", () => {
    const { onFinish } = renderSuccess();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));

    expect(onFinish).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(successKaraokeTestIds.action));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should have no close and no back button", () => {
    renderSuccess();
    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getAllByRole("button").map(button => button.textContent)).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/close|back/i)]),
    );
    expect(screen.queryByLabelText(/close|back/i)).toBeNull();
  });
});
