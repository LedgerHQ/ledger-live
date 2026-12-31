import React from "react";
import { render, screen } from "@testing-library/react";
import { AnimatedLogo } from "./AnimatedLogo";

jest.mock("@shared/lottie/web", () => {
  const MockLottie = (props: Record<string, unknown>) => (
    <div data-testid="lottie" data-is-paused={String(props.paused)} />
  );
  MockLottie.displayName = "MockLottie";
  return { Lottie: MockLottie };
});

jest.mock("./animations/dark-collapse.json", () => ({ id: "dark-collapse" }));
jest.mock("./animations/dark-expand.json", () => ({ id: "dark-expand" }));
jest.mock("./animations/light-collapse.json", () => ({ id: "light-collapse" }));
jest.mock("./animations/light-expand.json", () => ({ id: "light-expand" }));

describe("AnimatedLogo", () => {
  it("renders the Lottie component", () => {
    render(<AnimatedLogo collapsed={false} theme="dark" />);

    expect(screen.getByTestId("lottie")).toBeInTheDocument();
  });

  it("renders paused when not transitioning", () => {
    render(<AnimatedLogo collapsed={false} theme="dark" />);

    expect(screen.getByTestId("lottie")).toHaveAttribute("data-is-paused", "true");
  });

  it("renders with the light theme", () => {
    render(<AnimatedLogo collapsed={false} theme="light" />);

    expect(screen.getByTestId("lottie")).toBeInTheDocument();
  });

  it("renders when collapsed", () => {
    render(<AnimatedLogo collapsed theme="dark" />);

    expect(screen.getByTestId("lottie")).toBeInTheDocument();
  });

  it("stays paused after a collapse change when disabled", () => {
    const { rerender } = render(<AnimatedLogo collapsed={false} theme="dark" disabled />);
    rerender(<AnimatedLogo collapsed theme="dark" disabled />);

    expect(screen.getByTestId("lottie")).toHaveAttribute("data-is-paused", "true");
  });

  it("plays after a collapse change when enabled", () => {
    const { rerender } = render(<AnimatedLogo collapsed={false} theme="dark" />);
    rerender(<AnimatedLogo collapsed theme="dark" />);

    expect(screen.getByTestId("lottie")).toHaveAttribute("data-is-paused", "false");
  });
});
