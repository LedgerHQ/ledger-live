import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Karaoke, karaokeLineTestId, karaokeTestIds } from "./index";

const AUTO_ADVANCE_MS = 2000;
const PHRASES = ["First.", "Second.", "Last."];

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  Reflect.deleteProperty(window, "ResizeObserver");
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function waitOneStep() {
  act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS));
}

function renderAutoPlay(props: { action?: React.ReactNode; onAdvance?: (index: number) => void }) {
  return render(
    <Karaoke.Root
      phrases={PHRASES}
      tapLabel="Click to continue"
      autoAdvanceMs={AUTO_ADVANCE_MS}
      {...props}
    >
      <Karaoke.Sequence />
      <Karaoke.Final>
        <p>Final screen</p>
      </Karaoke.Final>
    </Karaoke.Root>,
  );
}

describe("Karaoke (web)", () => {
  it("should show the next phrase by itself after each wait", () => {
    const onAdvance = jest.fn();
    renderAutoPlay({ onAdvance });

    expect(screen.getByTestId(karaokeLineTestId(0))).toHaveTextContent("First.");
    expect(screen.queryByTestId(karaokeLineTestId(1))).toBeNull();

    waitOneStep();
    waitOneStep();

    expect(screen.getByTestId(karaokeLineTestId(2))).toHaveTextContent("Last.");
    expect(onAdvance.mock.calls).toEqual([[1], [2]]);
  });

  it("should keep the earlier phrases and mark only the newest one as current", () => {
    renderAutoPlay({});

    waitOneStep();

    expect(screen.getByText("First.")).not.toHaveAttribute("aria-current");
    expect(screen.getByText("Second.")).toHaveAttribute("aria-current", "step");
  });

  it("should show the hint where the action will be while it plays by itself", () => {
    renderAutoPlay({ action: <button type="button">Start my setup</button> });

    expect(screen.getByText("Click to continue")).toBeInTheDocument();
  });

  it("should stop on the last phrase and show the action", () => {
    const onAdvance = jest.fn();
    renderAutoPlay({ action: <button type="button">Start my setup</button>, onAdvance });

    waitOneStep();
    waitOneStep();
    waitOneStep();

    expect(screen.getByRole("button", { name: "Start my setup" })).toBeInTheDocument();
    expect(screen.queryByTestId(karaokeTestIds.advance)).toBeNull();
    expect(screen.getByText("Click to continue")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText("Final screen")).toBeNull();
    expect(onAdvance).toHaveBeenCalledTimes(2);
  });

  it("should move the focus to the action when the advance button had it", () => {
    renderAutoPlay({ action: <button type="button">Start my setup</button> });
    act(() => screen.getByTestId(karaokeTestIds.advance).focus());

    fireEvent.click(screen.getByTestId(karaokeTestIds.advance));
    waitOneStep();

    expect(screen.getByRole("button", { name: "Start my setup" })).toHaveFocus();
  });

  it("should leave the focus alone when the user moved it out of the story", () => {
    render(
      <>
        <button type="button">Elsewhere</button>
        <Karaoke.Root
          phrases={PHRASES}
          tapLabel="Click to continue"
          autoAdvanceMs={AUTO_ADVANCE_MS}
          action={<button type="button">Start my setup</button>}
        >
          <Karaoke.Sequence />
        </Karaoke.Root>
      </>,
    );
    act(() => screen.getByTestId(karaokeTestIds.advance).focus());
    act(() => screen.getByRole("button", { name: "Elsewhere" }).focus());

    waitOneStep();
    waitOneStep();

    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("should keep the phrase timing when the parent renders again", () => {
    const { rerender } = renderAutoPlay({ onAdvance: () => {} });

    act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS / 2));
    rerender(
      <Karaoke.Root
        phrases={PHRASES}
        tapLabel="Click to continue"
        autoAdvanceMs={AUTO_ADVANCE_MS}
        onAdvance={() => {}}
      >
        <Karaoke.Sequence />
      </Karaoke.Root>,
    );
    act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS / 2));

    expect(screen.getByText("Second.")).toBeInTheDocument();
  });

  it("should show the next phrase at once on a click", () => {
    renderAutoPlay({});

    fireEvent.click(screen.getByTestId(karaokeTestIds.advance));

    expect(screen.getByText("Second.")).toBeInTheDocument();
  });

  it("should wait a full step again after a click", () => {
    renderAutoPlay({});

    act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS / 2));
    fireEvent.click(screen.getByTestId(karaokeTestIds.advance));
    act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS / 2));

    expect(screen.getByText("Second.")).toBeInTheDocument();
    expect(screen.queryByText("Last.")).toBeNull();

    act(() => void jest.advanceTimersByTime(AUTO_ADVANCE_MS / 2));

    expect(screen.getByText("Last.")).toBeInTheDocument();
  });

  it("should replace the sequence with the final after the last phrase when there is no action", () => {
    const onAdvance = jest.fn();
    renderAutoPlay({ onAdvance });

    waitOneStep();
    waitOneStep();
    waitOneStep();

    expect(screen.getByText("Final screen")).toBeInTheDocument();
    expect(screen.queryByText("Last.")).toBeNull();
    expect(onAdvance).toHaveBeenLastCalledWith(PHRASES.length);
  });

  it("should wait for a click and show the hint when it does not play by itself", () => {
    render(
      <Karaoke.Root phrases={PHRASES} tapLabel="Click to continue">
        <Karaoke.Sequence />
      </Karaoke.Root>,
    );

    waitOneStep();

    expect(screen.queryByText("Second.")).toBeNull();
    expect(screen.getByText("Click to continue")).toBeInTheDocument();
  });

  it("should keep the shown phrases centered as the column grows", () => {
    let columnHeight = 40;
    let notifyResize: (() => void) | null = null;
    jest.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => columnHeight);
    window.ResizeObserver = class {
      constructor(callback: () => void) {
        notifyResize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    renderAutoPlay({});
    const column = screen.getByTestId(karaokeLineTestId(0)).parentElement;

    expect(column).toHaveStyle({ transform: "translateY(-20px)" });

    waitOneStep();
    columnHeight = 120;
    act(() => notifyResize?.());

    expect(column).toHaveStyle({ transform: "translateY(-60px)" });
  });

  it("should wait as long as the list says for each phrase, then show the final", () => {
    const onAdvance = jest.fn();
    render(
      <Karaoke.Root
        phrases={PHRASES}
        tapLabel="Click to continue"
        autoAdvanceMs={[1000, 3000, 500]}
        onAdvance={onAdvance}
      >
        <Karaoke.Sequence />
        <Karaoke.Final>
          <p>Final screen</p>
        </Karaoke.Final>
      </Karaoke.Root>,
    );

    act(() => void jest.advanceTimersByTime(999));
    expect(onAdvance).not.toHaveBeenCalled();
    act(() => void jest.advanceTimersByTime(1));
    expect(onAdvance).toHaveBeenLastCalledWith(1);

    act(() => void jest.advanceTimersByTime(2999));
    expect(onAdvance).toHaveBeenCalledTimes(1);
    act(() => void jest.advanceTimersByTime(1));
    expect(onAdvance).toHaveBeenLastCalledWith(2);

    act(() => void jest.advanceTimersByTime(500));
    expect(onAdvance).toHaveBeenLastCalledWith(3);
    expect(screen.getByText("Final screen")).toBeInTheDocument();
  });

  it("should repeat the last wait when the list is shorter than the phrases", () => {
    const onAdvance = jest.fn();
    render(
      <Karaoke.Root
        phrases={PHRASES}
        tapLabel="Click to continue"
        autoAdvanceMs={[1000]}
        onAdvance={onAdvance}
      >
        <Karaoke.Sequence />
      </Karaoke.Root>,
    );

    PHRASES.forEach(() => act(() => void jest.advanceTimersByTime(1000)));

    expect(onAdvance.mock.calls).toEqual([[1], [2], [3]]);
  });

  it("should move the focus into the final when the advance button had it", () => {
    render(
      <Karaoke.Root phrases={PHRASES} tapLabel="Click to continue" autoAdvanceMs={AUTO_ADVANCE_MS}>
        <Karaoke.Sequence />
        <Karaoke.Final>
          <button type="button">Start</button>
        </Karaoke.Final>
      </Karaoke.Root>,
    );
    act(() => screen.getByTestId(karaokeTestIds.advance).focus());

    waitOneStep();
    waitOneStep();
    waitOneStep();

    expect(screen.getByRole("button", { name: "Start" })).toHaveFocus();
  });

  it("should not take the focus from another control when the final shows", () => {
    render(
      <Karaoke.Root phrases={PHRASES} tapLabel="Click to continue" autoAdvanceMs={AUTO_ADVANCE_MS}>
        <Karaoke.Sequence />
        <Karaoke.Final>
          <button type="button">Start</button>
        </Karaoke.Final>
        <button type="button">Close</button>
      </Karaoke.Root>,
    );
    act(() => screen.getByTestId(karaokeTestIds.advance).focus());
    act(() => screen.getByRole("button", { name: "Close" }).focus());

    waitOneStep();
    waitOneStep();
    waitOneStep();

    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("should throw when a part is outside Karaoke.Root", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Karaoke.Sequence />)).toThrow("Karaoke parts must be inside Karaoke.Root");
  });
});
