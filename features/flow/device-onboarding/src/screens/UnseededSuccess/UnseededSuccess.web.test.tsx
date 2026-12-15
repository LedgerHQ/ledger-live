import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { unseededSuccessKaraokeTestIds } from "../../testIds";
import { UnseededSuccessScreen } from "./UnseededSuccess";

const PHRASE_READING_MS = 2200;

const copy = {
  deviceOnboarding: {
    karaoke: {
      clickToContinue: "Click to continue",
      success: {
        allSet: "You’re in control.",
        timeToExplore: "Time to explore your portfolio.",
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
  const onDone = jest.fn();
  render(
    <I18nTestProvider resources={{ en: { translation: copy } }}>
      <UnseededSuccessScreen onDone={onDone} />
    </I18nTestProvider>,
  );
  return { onDone };
}

describe("UnseededSuccessScreen (web)", () => {
  it("should show its phrases on their own, then the Explore now button with the last one", () => {
    renderSuccess();

    expect(screen.getByTestId(unseededSuccessKaraokeTestIds.screen)).toBeInTheDocument();
    expect(screen.getByText("You’re in control.")).toBeInTheDocument();
    expect(screen.queryByTestId(unseededSuccessKaraokeTestIds.action)).toBeNull();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));

    expect(screen.getByText("Time to explore your portfolio.")).toBeInTheDocument();
    expect(screen.getByTestId(unseededSuccessKaraokeTestIds.action)).toHaveTextContent(
      "Explore now",
    );
  });

  it("should finish on the button only, not when the last phrase has been shown", () => {
    const { onDone } = renderSuccess();

    act(() => void jest.advanceTimersByTime(PHRASE_READING_MS * 5));

    expect(onDone).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(unseededSuccessKaraokeTestIds.action));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
