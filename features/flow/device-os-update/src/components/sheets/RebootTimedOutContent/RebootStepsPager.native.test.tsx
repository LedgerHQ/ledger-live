import React from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "../../../__tests__/render";
import { RebootStepsPager } from "./RebootStepsPager";

const PAGE_WIDTH = 300;

function renderPager(onPageChange = jest.fn()) {
  render(
    <RebootStepsPager
      currentPage={1}
      onPageChange={onPageChange}
      pages={[
        { id: "first", content: <Text>First step</Text> },
        { id: "second", content: <Text>Second step</Text> },
      ]}
    />,
  );
  const pager = screen.getByTestId("os-update-reboot-steps");
  fireEvent(pager, "layout", { nativeEvent: { layout: { width: PAGE_WIDTH } } });
  return { pager, onPageChange };
}

const swipeTo = (pager: ReturnType<typeof screen.getByTestId>, offset: number) =>
  fireEvent(pager, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: offset } } });

describe("RebootStepsPager", () => {
  it("waits for its width before laying out the pages", () => {
    render(
      <RebootStepsPager
        currentPage={1}
        onPageChange={jest.fn()}
        pages={[{ id: "first", content: <Text>First step</Text> }]}
      />,
    );

    expect(screen.queryByText("First step")).toBeNull();
  });

  it("renders every page", () => {
    renderPager();

    expect(screen.getByText("First step")).toBeVisible();
    expect(screen.getByText("Second step")).toBeVisible();
  });

  it("reports the page a swipe settles on, 1-based", () => {
    const { pager, onPageChange } = renderPager();

    swipeTo(pager, PAGE_WIDTH);
    expect(onPageChange).toHaveBeenLastCalledWith(2);

    swipeTo(pager, 0);
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });
});
