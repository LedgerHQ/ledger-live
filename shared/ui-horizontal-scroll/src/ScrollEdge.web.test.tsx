import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScrollEdge } from "./ScrollEdge";

jest.mock("@shared/i18n", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe("ScrollEdge", () => {
  it.each(["left", "right"] as const)("renders the %s arrow with its label", direction => {
    render(<ScrollEdge direction={direction} onClick={jest.fn()} />);

    expect(screen.getByTestId(`scroll-arrow-${direction}`)).toBeVisible();
    expect(
      screen.getByLabelText(direction === "left" ? "common.scrollLeft" : "common.scrollRight"),
    ).toBeVisible();
  });

  it("keeps the gradient visible while only the arrow waits for the hover", () => {
    render(<ScrollEdge direction="left" onClick={jest.fn()} />);

    const edge = screen.getByTestId("scroll-arrow-left");
    const arrowWrapper = screen.getByLabelText("common.scrollLeft").parentElement;

    expect(edge).not.toHaveClass("opacity-0");
    expect(edge.querySelector(".bg-gradient-to-r")).toBeInTheDocument();
    expect(arrowWrapper).toHaveClass("opacity-0", "group-hover/horizontal-scroll:opacity-100");
  });

  it("removes only the gradient with hideGradient", () => {
    render(<ScrollEdge direction="left" onClick={jest.fn()} hideGradient />);

    const edge = screen.getByTestId("scroll-arrow-left");

    expect(edge.querySelector(".bg-gradient-to-r")).not.toBeInTheDocument();
    expect(screen.getByLabelText("common.scrollLeft")).toBeInTheDocument();
  });

  it("calls onClick when the arrow is clicked", async () => {
    const onClick = jest.fn();
    render(<ScrollEdge direction="right" onClick={onClick} />);

    await userEvent.click(screen.getByLabelText("common.scrollRight"));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
