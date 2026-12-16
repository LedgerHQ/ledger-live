import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HorizontalScroll } from "./HorizontalScroll";
import { useHorizontalScroll } from "./useHorizontalScroll";

jest.mock("./useHorizontalScroll");
jest.mock("@shared/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const mockScrollLeft = jest.fn();
const mockScrollRight = jest.fn();
const mockUseHorizontalScroll = jest.mocked(useHorizontalScroll);

const AT_START = {
  scrollContainerRef: { current: null },
  isAtStart: true,
  isAtEnd: false,
  scrollLeft: mockScrollLeft,
  scrollRight: mockScrollRight,
};

function renderScroll() {
  render(
    <HorizontalScroll data-testid="carousel" scrollContainerTestId="scroll-container">
      <div data-testid="child">content</div>
    </HorizontalScroll>,
  );
}

describe("HorizontalScroll", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseHorizontalScroll.mockReturnValue(AT_START);
  });

  it("renders the children and forwards the test ids", () => {
    renderScroll();

    expect(screen.getByTestId("carousel")).toBeVisible();
    expect(screen.getByTestId("scroll-container")).toContainElement(screen.getByTestId("child"));
  });

  it("hides the left edge and shows the right edge at the start", () => {
    renderScroll();

    expect(screen.queryByTestId("scroll-arrow-left")).not.toBeInTheDocument();
    expect(screen.getByTestId("scroll-arrow-right")).toBeInTheDocument();
  });

  it("shows only the left edge at the end", () => {
    mockUseHorizontalScroll.mockReturnValue({ ...AT_START, isAtStart: false, isAtEnd: true });

    renderScroll();

    expect(screen.getByTestId("scroll-arrow-left")).toBeInTheDocument();
    expect(screen.queryByTestId("scroll-arrow-right")).not.toBeInTheDocument();
  });

  it("scrolls when an edge is clicked", async () => {
    mockUseHorizontalScroll.mockReturnValue({ ...AT_START, isAtStart: false });
    renderScroll();

    await userEvent.click(screen.getByLabelText("common.scrollLeft"));
    await userEvent.click(screen.getByLabelText("common.scrollRight"));

    expect(mockScrollLeft).toHaveBeenCalledTimes(1);
    expect(mockScrollRight).toHaveBeenCalledTimes(1);
  });

  it("notifies the edge that was clicked, once", async () => {
    mockUseHorizontalScroll.mockReturnValue({ ...AT_START, isAtStart: false });
    const onScrollLeft = jest.fn();
    const onScrollRight = jest.fn();
    render(
      <HorizontalScroll onScrollLeft={onScrollLeft} onScrollRight={onScrollRight}>
        <div>content</div>
      </HorizontalScroll>,
    );

    await userEvent.click(screen.getByLabelText("common.scrollRight"));

    expect(onScrollRight).toHaveBeenCalledTimes(1);
    expect(onScrollLeft).not.toHaveBeenCalled();
    expect(mockScrollRight).toHaveBeenCalledTimes(1);
  });

  it("reveals an edge arrow for keyboard focus, not only on hover", () => {
    renderScroll();

    const arrowWrapper = screen.getByLabelText("common.scrollRight").parentElement;

    expect(arrowWrapper).toHaveClass(
      "focus-within:opacity-100",
      "group-hover/horizontal-scroll:opacity-100",
    );
  });

  it("scopes its hover group so the cards it contains keep their own hover state", () => {
    renderScroll();

    const root = screen.getByTestId("carousel");

    expect(root).toHaveClass("group/horizontal-scroll");
    expect(root).not.toHaveClass("group");
  });
});
