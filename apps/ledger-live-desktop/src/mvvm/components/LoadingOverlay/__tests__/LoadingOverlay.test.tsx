import React from "react";
import { getEnvDefault, setEnv } from "@shared/env";
import { render, screen } from "tests/testSetup";
import { LoadingOverlay } from "../index";

const getStrip = () => screen.getByRole("presentation");

const getReducedMotionCss = () =>
  Array.from(document.styleSheets)
    .flatMap(sheet => Array.from(sheet.cssRules))
    .map(rule => rule.cssText)
    .filter(cssText => cssText.includes("prefers-reduced-motion"))
    .join("\n");

describe("LoadingOverlay", () => {
  afterEach(() => {
    setEnv("PLAYWRIGHT_RUN", getEnvDefault("PLAYWRIGHT_RUN"));
  });

  it("should animate the pre-blurred strip when running normally", () => {
    render(<LoadingOverlay theme="dark" />);

    expect(getStrip()).toHaveStyle({ animationPlayState: "running" });
  });

  it("should hold the first frame when running under Playwright", () => {
    setEnv("PLAYWRIGHT_RUN", true);

    render(<LoadingOverlay theme="dark" />);

    expect(getStrip()).toHaveStyle({ animationPlayState: "paused" });
  });

  it("should disable the animation when the user prefers reduced motion", () => {
    render(<LoadingOverlay theme="dark" />);

    expect(getReducedMotionCss()).toMatch(/animation:\s*none/);
  });
});
