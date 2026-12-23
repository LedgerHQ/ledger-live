import React from "react";
import { fireEvent, render, screen } from "../../../__tests__/render";
import { RebootStepsPager } from "./RebootStepsPager";

const PAGE_WIDTH = 300;

function renderPager(onPageChange = jest.fn()) {
  render(
    <RebootStepsPager
      currentPage={1}
      onPageChange={onPageChange}
      pages={[
        { id: "first", content: <p>First step</p> },
        { id: "second", content: <p>Second step</p> },
      ]}
    />,
  );
  const pager = screen.getByTestId("os-update-reboot-steps");
  Object.defineProperty(pager, "clientWidth", { value: PAGE_WIDTH });
  return { pager, onPageChange };
}

const swipeTo = (pager: HTMLElement, offset: number) => {
  pager.scrollLeft = offset;
  fireEvent.scroll(pager);
};

describe("RebootStepsPager", () => {
  it("renders every page", () => {
    renderPager();

    expect(screen.getByText("First step")).toBeInTheDocument();
    expect(screen.getByText("Second step")).toBeInTheDocument();
  });

  it("reports the page a swipe settles on, 1-based", () => {
    const { pager, onPageChange } = renderPager();

    swipeTo(pager, PAGE_WIDTH);
    expect(onPageChange).toHaveBeenLastCalledWith(2);

    swipeTo(pager, 0);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });
});
