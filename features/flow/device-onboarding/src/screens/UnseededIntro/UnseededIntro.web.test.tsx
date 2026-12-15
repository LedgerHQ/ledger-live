import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import { UnseededIntroScreen } from "./UnseededIntro";

const PHRASE_READING_MS = 2200;

const copy = {
  deviceOnboarding: {
    karaoke: {
      clickToContinue: "Click to continue",
      intro: {
        takeControl: "Your Ledger device is connected.",
        keysStayWithYou: "Now, let’s make it yours.",
        nothingMoves: "First, a quick Genuine Check.",
        setUp: "It cryptographically verifies your Ledger OS™ authenticity.",
        cta: "Start Genuine Check",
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

function renderIntro() {
  const onFinish = jest.fn();
  render(
    <I18nTestProvider resources={{ en: { translation: copy } }}>
      <UnseededIntroScreen onFinish={onFinish} />
    </I18nTestProvider>,
  );
  return { onFinish };
}

describe("UnseededIntroScreen (web)", () => {
  it("should show the phrases one by one, then finish on the button", () => {
    const { onFinish } = renderIntro();

    expect(screen.getByText("Your Ledger device is connected.")).toBeInTheDocument();
    expect(screen.queryByTestId(unseededIntroKaraokeTestIds.action)).toBeNull();

    for (const _nextPhrase of [1, 2, 3]) {
      act(() => void jest.advanceTimersByTime(PHRASE_READING_MS));
    }

    expect(
      screen.getByText("It cryptographically verifies your Ledger OS™ authenticity."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByTestId(unseededIntroKaraokeTestIds.action));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
