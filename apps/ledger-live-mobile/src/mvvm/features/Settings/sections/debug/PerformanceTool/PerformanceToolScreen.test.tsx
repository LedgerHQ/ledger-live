import React from "react";
import { getProcessStartTime } from "@shared/native-performance";
import { render, screen } from "@tests/test-renderer";
import { startupEvents, startupFirstImportTime } from "LLM/utils/logStartupTime";
import { resetStartupOriginForTests, STARTUP_EVENTS } from "LLM/utils/resolveStartupEvents";
import { PerformanceToolScreen } from "./PerformanceToolScreen";

jest.mock("@shared/native-performance", () => ({ getProcessStartTime: jest.fn() }));

const mockGetProcessStartTime = jest.mocked(getProcessStartTime);

describe("Debug Performance screen", () => {
  const originalDev = __DEV__;

  afterEach(() => {
    startupEvents.splice(0);
    resetStartupOriginForTests();
    Object.defineProperty(global, "__DEV__", { value: originalDev, configurable: true });
  });

  it.each([
    { dev: true, processStart: null, description: /dev builds/, duration: "340 ms" },
    {
      dev: false,
      processStart: null,
      description: /native initialization time is not available/,
      duration: "340 ms",
    },
    {
      dev: false,
      processStart: startupFirstImportTime - 1000,
      description: /from the app process start/,
      duration: "1340 ms",
    },
  ])(
    "shows $duration with the $description explanation",
    ({ dev, processStart, description, duration }) => {
      Object.defineProperty(global, "__DEV__", { value: dev, configurable: true });
      mockGetProcessStartTime.mockReturnValue(processStart);
      startupEvents.push(
        { event: STARTUP_EVENTS.NAV_READY, time: startupFirstImportTime + 340 },
        { event: "Custom step", time: startupFirstImportTime + 500 },
      );

      render(<PerformanceToolScreen />);

      expect(screen.getByText(description)).toBeOnTheScreen();
      expect(screen.getByText("Splash screen faded (x1)")).toBeOnTheScreen();
      expect(screen.getByText("Custom step (x1)")).toBeOnTheScreen();
      expect(screen.getAllByText(duration)).toHaveLength(2);
    },
  );

  it("shows a zero startup time when the app has not finished starting", () => {
    render(<PerformanceToolScreen />);

    expect(screen.getByText("0 ms")).toBeOnTheScreen();
  });
});
