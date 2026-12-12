import React from "react";
import { render, screen } from "tests/testSetup";
import { LoadingOverlay } from "../index";

const getStrip = () => screen.getByRole("presentation");

describe("LoadingOverlay", () => {
  const initialPlaywrightRun = process.env.PLAYWRIGHT_RUN;

  beforeEach(() => {
    delete process.env.PLAYWRIGHT_RUN;
  });

  afterAll(() => {
    if (initialPlaywrightRun !== undefined) process.env.PLAYWRIGHT_RUN = initialPlaywrightRun;
  });

  it("should animate the pre-blurred strip when running normally", () => {
    render(<LoadingOverlay theme="dark" />);

    expect(getStrip()).toHaveClass("animate-loading-overlay-rise");
    expect(getStrip()).toHaveStyle({ animationPlayState: "running" });
  });

  it("should hold the first frame when running under Playwright", () => {
    process.env.PLAYWRIGHT_RUN = "1";

    render(<LoadingOverlay theme="dark" />);

    expect(getStrip()).toHaveStyle({ animationPlayState: "paused" });
  });

  it("should disable the animation when the user prefers reduced motion", () => {
    render(<LoadingOverlay theme="dark" />);

    expect(getStrip()).toHaveClass("motion-reduce:animate-none");
  });
});
