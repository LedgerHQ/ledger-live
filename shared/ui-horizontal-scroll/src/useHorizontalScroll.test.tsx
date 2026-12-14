import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useHorizontalScroll } from "./useHorizontalScroll";

type Metrics = { scrollLeft: number; clientWidth: number; scrollWidth: number };

const resizeCallbacks: Array<() => void> = [];
const resizeObservers: Array<{ observe: jest.Mock; disconnect: jest.Mock }> = [];

class ResizeObserverStub {
  observe = jest.fn();
  disconnect = jest.fn();
  constructor(callback: () => void) {
    resizeCallbacks.push(callback);
    resizeObservers.push(this);
  }
}

function setMetrics(element: HTMLElement, metrics: Partial<Metrics>) {
  for (const [name, value] of Object.entries(metrics)) {
    Object.defineProperty(element, name, { value, configurable: true });
  }
}

function Harness({ items = 1, rows = 1 }: Readonly<{ items?: number; rows?: number }>) {
  const { scrollContainerRef, isAtStart, isAtEnd, scrollLeft, scrollRight } = useHorizontalScroll();
  return (
    <div>
      <div ref={scrollContainerRef} data-testid="container">
        {Array.from({ length: rows }, (_row, row) => (
          <div key={row} data-testid="row">
            {Array.from({ length: items }, (_, index) => (
              <span key={index}>item</span>
            ))}
          </div>
        ))}
      </div>
      <output data-testid="state">{`${isAtStart ? "start" : "scrolled"} ${isAtEnd ? "end" : "more"}`}</output>
      <button onClick={scrollLeft}>left</button>
      <button onClick={scrollRight}>right</button>
    </div>
  );
}

const state = () => screen.getByTestId("state").textContent;
const container = () => screen.getByTestId("container");

describe("useHorizontalScroll", () => {
  beforeAll(() => {
    globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
  });

  beforeEach(() => {
    resizeCallbacks.length = 0;
    resizeObservers.length = 0;
    jest.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(500);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("starts at the start with more content to show when the row overflows", () => {
    render(<Harness />);

    expect(state()).toBe("start more");
  });

  it("is at the end from the start when the row fits", () => {
    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(100);

    render(<Harness />);

    expect(state()).toBe("start end");
  });

  it("follows the scroll position", () => {
    render(<Harness />);

    setMetrics(container(), { scrollLeft: 150 });
    fireEvent.scroll(container());
    expect(state()).toBe("scrolled more");

    setMetrics(container(), { scrollLeft: 400 });
    fireEvent.scroll(container());
    expect(state()).toBe("scrolled end");

    setMetrics(container(), { scrollLeft: 0 });
    fireEvent.scroll(container());
    expect(state()).toBe("start more");
  });

  it("measures again when the container or its row is resized", () => {
    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(100);
    render(<Harness />);
    expect(state()).toBe("start end");

    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(500);
    act(() => resizeCallbacks[0]());

    expect(state()).toBe("start more");
  });

  it("measures again when content is added to a row whose size does not change", async () => {
    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(100);
    const { rerender } = render(<Harness items={0} />);
    expect(state()).toBe("start end");

    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(500);
    rerender(<Harness items={5} />);

    await waitFor(() => expect(state()).toBe("start more"));
  });

  it("observes the container and its row, and stops on unmount", () => {
    const { unmount } = render(<Harness />);
    const [observer] = resizeObservers;

    expect(observer.observe).toHaveBeenCalledWith(container());
    expect(observer.observe).toHaveBeenCalledWith(screen.getByTestId("row"));

    unmount();

    expect(observer.disconnect).toHaveBeenCalled();
  });

  it("measures again when a card other than the first is resized", () => {
    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(100);
    render(<Harness rows={2} />);
    const [observer] = resizeObservers;
    expect(state()).toBe("start end");
    expect(observer.observe).toHaveBeenCalledWith(screen.getAllByTestId("row")[1]);

    jest.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(500);
    act(() => resizeCallbacks[0]());

    expect(state()).toBe("start more");
  });

  it("scrolls by one step on each side", () => {
    render(<Harness />);
    const scrollBy = jest.fn();
    setMetrics(container(), { scrollBy } as unknown as Partial<Metrics>);

    fireEvent.click(screen.getByText("left"));
    fireEvent.click(screen.getByText("right"));

    expect(scrollBy).toHaveBeenNthCalledWith(1, { left: -300, behavior: "smooth" });
    expect(scrollBy).toHaveBeenNthCalledWith(2, { left: 300, behavior: "smooth" });
  });
});
