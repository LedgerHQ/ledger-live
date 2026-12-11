import React from "react";
import { act, render, screen } from "@testing-library/react";
import { GLOW_DEFAULTS, GLOW_FADE_MS, Glow } from "./index";
import { CONTEXT_RESTORE_TIMEOUT_MS } from "./glowEngine";
import { installFakeBrowser } from "./testing/fakeBrowser";

const ONE_FRAME_MS = 16;

let browser: ReturnType<typeof installFakeBrowser>;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, "warn").mockImplementation(() => {});
  browser = installFakeBrowser();
});

afterEach(() => {
  act(() => browser.setTabHidden(false));
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function advanceTime(ms: number) {
  act(() => void jest.advanceTimersByTime(ms));
}

function lastUniform(name: string): number[] {
  const context = browser.contexts[browser.contexts.length - 1];
  const setters = [context.mocks.uniform1f, context.mocks.uniform3f, context.mocks.uniform4f];
  const calls = setters.flatMap(setter => setter.mock.calls).filter(([a]) => a.name === name);
  return calls[calls.length - 1].slice(1);
}

function countDraws() {
  return browser.contexts[0].mocks.drawArrays.mock.calls.length;
}

function fades() {
  return { top: lastUniform("uFadeTop")[0], bottom: lastUniform("uFadeBottom")[0] };
}

describe("Glow on web", () => {
  describe("canvas", () => {
    it("should be inert and carry the test id", () => {
      render(<Glow testID="glow" />);

      const canvas = screen.getByTestId("glow");
      expect(canvas.tagName).toBe("CANVAS");
      expect(canvas).toHaveStyle({ pointerEvents: "none" });
    });

    it("should have the size of its parent in points, even on a 2x screen", () => {
      Object.defineProperty(window, "devicePixelRatio", { value: 2, configurable: true });
      render(<Glow testID="glow" />);

      advanceTime(ONE_FRAME_MS);

      const canvas = screen.getByTestId("glow") as HTMLCanvasElement;
      expect([canvas.width, canvas.height]).toEqual([400, 300]);
      expect(lastUniform("uDpr")).toEqual([1]);
    });

    it("should never have a size of 0", () => {
      Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", {
        value: 0,
        configurable: true,
      });
      Object.defineProperty(HTMLCanvasElement.prototype, "clientHeight", {
        value: 0,
        configurable: true,
      });
      render(<Glow testID="glow" />);

      advanceTime(ONE_FRAME_MS);

      const canvas = screen.getByTestId("glow") as HTMLCanvasElement;
      expect([canvas.width, canvas.height]).toEqual([1, 1]);
    });
  });

  describe("fades", () => {
    it("should show the first value at once", () => {
      render(<Glow showTop showBottom={false} />);

      advanceTime(ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 1, bottom: 0 });
    });

    it("should wait delayMs before a change starts", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);

      rerender(<Glow showTop={false} showBottom delayMs={300} />);
      advanceTime(250);

      expect(fades()).toEqual({ top: 1, bottom: 0 });
    });

    it("should fade both glows together, so a swap is a crossfade", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);

      rerender(<Glow showTop={false} showBottom />);
      advanceTime(GLOW_FADE_MS / 2);
      expect(fades().top).toBeCloseTo(0.5, 1);
      expect(fades().bottom).toBeCloseTo(0.5, 1);

      advanceTime(GLOW_FADE_MS / 2 + ONE_FRAME_MS);
      expect(fades()).toEqual({ top: 0, bottom: 1 });
    });
  });

  describe("frame rate", () => {
    it("should draw at most 30 frames a second while no fade runs", () => {
      render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);
      const drawsBefore = countDraws();

      advanceTime(1000);

      expect(countDraws() - drawsBefore).toBeGreaterThanOrEqual(25);
      expect(countDraws() - drawsBefore).toBeLessThanOrEqual(31);
    });

    it("should draw every frame while a fade runs", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(1000);
      rerender(<Glow showTop={false} showBottom />);
      const drawsBefore = countDraws();

      advanceTime(GLOW_FADE_MS / 2);

      expect(countDraws() - drawsBefore).toBeGreaterThanOrEqual(
        Math.floor(GLOW_FADE_MS / 2 / ONE_FRAME_MS) - 1,
      );
    });
  });

  describe("no glow shown", () => {
    it("should draw the canvas color once, and then draw no more frames", () => {
      render(<Glow showTop={false} showBottom={false} />);

      advanceTime(ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 0, bottom: 0 });
      expect(jest.getTimerCount()).toBe(0);
    });

    it("should draw again when a glow shows", () => {
      const { rerender } = render(<Glow showTop={false} showBottom={false} />);
      advanceTime(ONE_FRAME_MS);

      rerender(<Glow showTop showBottom={false} />);
      advanceTime(GLOW_FADE_MS / 2);

      expect(fades().top).toBeCloseTo(0.5, 1);
    });

    it("should stop drawing when a fade out ends", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);

      rerender(<Glow showTop={false} showBottom={false} />);
      advanceTime(GLOW_FADE_MS + ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 0, bottom: 0 });
      expect(jest.getTimerCount()).toBe(0);
    });
  });

  describe("look", () => {
    it("should draw with the defaults, and the params on top", () => {
      render(<Glow params={{ grain: 0.9 }} />);

      advanceTime(ONE_FRAME_MS);

      const { intensity, opacity, grainSize } = GLOW_DEFAULTS;
      expect(lastUniform("uLook")).toEqual([intensity, opacity, 0.9, grainSize]);
    });

    it("should draw on the canvas color", () => {
      render(<Glow canvasColor="#ffffff" />);

      advanceTime(ONE_FRAME_MS);

      expect(lastUniform("uCanvas")).toEqual([1, 1, 1]);
    });

    it("should read a CSS variable defined on a parent of the glow", () => {
      render(
        <div style={{ "--panel-canvas": "rgb(255, 255, 255)" } as React.CSSProperties}>
          <Glow canvasColor="var(--panel-canvas)" />
        </div>,
      );

      advanceTime(ONE_FRAME_MS);

      expect(lastUniform("uCanvas")).toEqual([1, 1, 1]);
    });

    it("should draw on the new color when a parent changes its CSS variable", async () => {
      render(
        <div
          data-testid="panel"
          style={{ "--panel-canvas": "rgb(0, 0, 0)" } as React.CSSProperties}
        >
          <Glow canvasColor="var(--panel-canvas)" />
        </div>,
      );
      advanceTime(ONE_FRAME_MS);
      expect(lastUniform("uCanvas")).toEqual([0, 0, 0]);

      await act(async () => {
        screen.getByTestId("panel").style.setProperty("--panel-canvas", "rgb(255, 255, 255)");
      });
      advanceTime(ONE_FRAME_MS);

      expect(lastUniform("uCanvas")).toEqual([1, 1, 1]);
    });

    describe("when the theme changes", () => {
      const rootStyle = document.documentElement.style;

      beforeEach(() => {
        rootStyle.setProperty("--theme-canvas", "rgb(0, 0, 0)");
      });

      afterEach(() => {
        rootStyle.removeProperty("--theme-canvas");
      });

      async function switchToLightTheme() {
        await act(async () => {
          rootStyle.setProperty("--theme-canvas", "rgb(255, 255, 255)");
        });
      }

      it("should draw on the new canvas color", async () => {
        render(<Glow canvasColor="var(--theme-canvas)" />);
        advanceTime(ONE_FRAME_MS);
        expect(lastUniform("uCanvas")).toEqual([0, 0, 0]);

        await switchToLightTheme();
        advanceTime(ONE_FRAME_MS);

        expect(lastUniform("uCanvas")).toEqual([1, 1, 1]);
      });

      it("should stop watching the theme once unmounted", async () => {
        const { unmount } = render(<Glow canvasColor="var(--theme-canvas)" />);
        advanceTime(ONE_FRAME_MS);
        unmount();
        const getComputedStyle = jest.mocked(window.getComputedStyle);
        getComputedStyle.mockClear();

        await switchToLightTheme();

        expect(getComputedStyle).not.toHaveBeenCalled();
      });
    });
  });

  describe("reduce motion", () => {
    beforeEach(() => {
      browser.isReduceMotion = true;
    });

    it("should redraw at the new resolution when the window moves to another screen", () => {
      act(() => browser.setPixelRatio(0.5));
      render(<Glow testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow") as HTMLCanvasElement;
      expect([canvas.width, canvas.height]).toEqual([200, 150]);

      act(() => browser.setPixelRatio(1));
      advanceTime(ONE_FRAME_MS);

      expect([canvas.width, canvas.height]).toEqual([400, 300]);
    });

    it("should keep watching the resolution after it changed once", () => {
      act(() => browser.setPixelRatio(0.5));
      render(<Glow testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      act(() => browser.setPixelRatio(1));
      advanceTime(ONE_FRAME_MS);

      act(() => browser.setPixelRatio(0.75));
      advanceTime(ONE_FRAME_MS);

      const canvas = screen.getByTestId("glow") as HTMLCanvasElement;
      expect([canvas.width, canvas.height]).toEqual([300, 225]);
    });

    it("should stop the clock", () => {
      render(<Glow />);

      advanceTime(1000);

      expect(lastUniform("uTime")[0]).toBe(0);
    });

    it("should make a change instant, and then draw no more frames", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);

      rerender(<Glow showTop={false} showBottom delayMs={300} />);
      advanceTime(ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 0, bottom: 1 });
      expect(jest.getTimerCount()).toBe(0);
    });

    it("should finish a running fade when reduce motion is turned on", () => {
      browser.isReduceMotion = false;
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);
      rerender(<Glow showTop={false} showBottom />);
      advanceTime(200);

      act(() => browser.setReduceMotion(true));
      advanceTime(ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 0, bottom: 1 });
    });

    it("should move again when reduce motion is turned off", () => {
      render(<Glow />);
      advanceTime(ONE_FRAME_MS);
      expect(jest.getTimerCount()).toBe(0);

      act(() => browser.setReduceMotion(false));
      advanceTime(1000);

      expect(lastUniform("uTime")[0]).toBeGreaterThan(0);
    });

    it("should draw one more frame when the canvas changes size", () => {
      render(<Glow />);
      advanceTime(ONE_FRAME_MS);
      const drawsBefore = countDraws();

      act(() => browser.resize());
      advanceTime(ONE_FRAME_MS);

      expect(countDraws()).toBe(drawsBefore + 1);
    });
  });

  describe("fallback", () => {
    const fallback = <span>Static glow</span>;

    it("should not show while WebGL works", () => {
      render(<Glow fallback={fallback} />);

      advanceTime(ONE_FRAME_MS);

      expect(screen.queryByText("Static glow")).toBeNull();
    });

    it("should show when there is no WebGL", () => {
      browser.hasWebGl = false;

      render(<Glow fallback={fallback} />);

      expect(screen.getByText("Static glow")).toBeInTheDocument();
    });

    it("should show when drawing a frame throws", () => {
      render(<Glow fallback={fallback} />);
      browser.contexts[0].mocks.drawArrays.mockImplementation(() => {
        throw new Error("GPU error");
      });

      advanceTime(ONE_FRAME_MS);

      expect(screen.getByText("Static glow")).toBeInTheDocument();
    });

    it("should stop listening to the browser when WebGL cannot start", () => {
      browser.hasWebGl = false;

      render(<Glow fallback={fallback} />);

      expect(browser.isObservingSize).toBe(false);
      expect(browser.mediaListeners).toHaveLength(0);
    });

    it("should show when the shader does not compile", () => {
      browser.compileFails = true;

      render(<Glow fallback={fallback} />);

      expect(screen.getByText("Static glow")).toBeInTheDocument();
      expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("syntax error"));
    });

    it("should show when a lost context does not come back", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);

      act(() => void screen.getByTestId("glow").dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);

      expect(screen.getByText("Static glow")).toBeInTheDocument();
    });

    it("should not show when a lost context comes back, and should draw again", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");

      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);

      const { mocks } = browser.contexts[0];
      const drawsBefore = countDraws();
      advanceTime(ONE_FRAME_MS * 2);
      expect(screen.queryByText("Static glow")).toBeNull();
      expect(mocks.createProgram).toHaveBeenCalledTimes(2);
      expect(countDraws()).toBeGreaterThan(drawsBefore);
    });

    it("should go away and draw again when a lost context comes back after the wait", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);
      expect(screen.getByText("Static glow")).toBeInTheDocument();

      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);

      expect(screen.queryByText("Static glow")).toBeNull();
      expect(screen.getByTestId("glow")).toBe(canvas);
      expect(browser.contexts[0].mocks.createProgram).toHaveBeenCalledTimes(2);
    });

    it("should draw on a color that changed while it showed", async () => {
      render(
        <div
          data-testid="panel"
          style={{ "--panel-canvas": "rgb(0, 0, 0)" } as React.CSSProperties}
        >
          <Glow fallback={fallback} canvasColor="var(--panel-canvas)" testID="glow" />
        </div>,
      );
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);

      await act(async () => {
        screen.getByTestId("panel").style.setProperty("--panel-canvas", "rgb(255, 255, 255)");
      });
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);

      expect(lastUniform("uCanvas")).toEqual([1, 1, 1]);
    });

    it("should wait for the tab to show before it takes the GPU back", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);
      const { mocks } = browser.contexts[0];

      act(() => browser.setTabHidden(true));
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);
      expect(mocks.createProgram).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Static glow")).toBeInTheDocument();

      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);
      expect(mocks.createProgram).toHaveBeenCalledTimes(2);
      expect(screen.queryByText("Static glow")).toBeNull();
    });

    it("should keep the fallback when the context is lost again while the tab is hidden", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);
      act(() => browser.setTabHidden(true));
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      browser.contexts[0].setLost(true);

      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);
      expect(screen.getByText("Static glow")).toBeInTheDocument();

      browser.contexts[0].setLost(false);
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);
      expect(screen.queryByText("Static glow")).toBeNull();
    });

    it("should keep waiting for the late restore while the tab is hidden", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);

      act(() => browser.setTabHidden(true));
      act(() => browser.setTabHidden(false));
      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);

      expect(browser.contexts[0].loseContext.loseContext).not.toHaveBeenCalled();
      expect(screen.queryByText("Static glow")).toBeNull();
    });

    it("should stay when a shader error comes after a late restore", () => {
      render(<Glow fallback={fallback} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      const canvas = screen.getByTestId("glow");
      act(() => void canvas.dispatchEvent(new Event("webglcontextlost")));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);
      browser.contexts[0].mocks.getShaderParameter.mockReturnValue(false);

      act(() => void canvas.dispatchEvent(new Event("webglcontextrestored")));
      advanceTime(ONE_FRAME_MS);

      expect(screen.getByText("Static glow")).toBeInTheDocument();
    });
  });

  describe("hidden tab", () => {
    it("should free the program and the context, and draw no frames", () => {
      render(<Glow />);
      advanceTime(ONE_FRAME_MS);

      act(() => browser.setTabHidden(true));

      const { mocks, loseContext } = browser.contexts[0];
      expect(mocks.deleteProgram).toHaveBeenCalledTimes(1);
      expect(loseContext.loseContext).toHaveBeenCalledTimes(1);
      expect(jest.getTimerCount()).toBe(0);
    });

    it("should get the context back and draw again when the tab shows", () => {
      render(<Glow fallback={<span>Static glow</span>} />);
      advanceTime(ONE_FRAME_MS);
      act(() => browser.setTabHidden(true));

      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);

      const { mocks, loseContext } = browser.contexts[0];
      expect(loseContext.restoreContext).toHaveBeenCalledTimes(1);
      expect(mocks.createProgram).toHaveBeenCalledTimes(2);
      expect(screen.queryByText("Static glow")).toBeNull();
    });

    it("should not create a context while the tab is hidden at start", () => {
      act(() => browser.setTabHidden(true));
      render(<Glow />);
      expect(browser.contexts).toHaveLength(0);

      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);

      expect(countDraws()).toBeGreaterThan(0);
    });

    it("should not show the fallback when the context is lost while the tab is hidden", () => {
      render(<Glow fallback={<span>Static glow</span>} testID="glow" />);
      advanceTime(ONE_FRAME_MS);
      browser.contexts[0].setLost(true);
      act(() => void screen.getByTestId("glow").dispatchEvent(new Event("webglcontextlost")));

      act(() => browser.setTabHidden(true));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS * 2);
      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);

      expect(screen.queryByText("Static glow")).toBeNull();
      expect(countDraws()).toBeGreaterThan(1);
    });

    it("should draw at once when the browser gave the context back while the tab was hidden", () => {
      render(<Glow />);
      advanceTime(ONE_FRAME_MS);
      act(() => browser.setTabHidden(true));
      browser.contexts[0].setLost(false);
      const { restoreContext } = browser.contexts[0].loseContext;

      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);

      expect(restoreContext).not.toHaveBeenCalled();
      expect(browser.contexts[0].mocks.createProgram).toHaveBeenCalledTimes(2);
    });

    it("should get the context back when the tab shows before the browser reports the loss", () => {
      browser.isContextLostEventLate = true;
      render(<Glow fallback={<div>Static glow</div>} />);
      advanceTime(ONE_FRAME_MS);

      act(() => browser.setTabHidden(true));
      act(() => browser.setTabHidden(false));
      advanceTime(CONTEXT_RESTORE_TIMEOUT_MS);

      expect(screen.queryByText("Static glow")).toBeNull();
      expect(browser.contexts[0].mocks.createProgram).toHaveBeenCalledTimes(2);
    });

    it("should finish a fade that ran out while the tab was hidden", () => {
      const { rerender } = render(<Glow showTop showBottom={false} />);
      advanceTime(ONE_FRAME_MS);
      rerender(<Glow showTop={false} showBottom />);
      advanceTime(100);

      act(() => browser.setTabHidden(true));
      advanceTime(GLOW_FADE_MS * 2);
      act(() => browser.setTabHidden(false));
      advanceTime(ONE_FRAME_MS);

      expect(fades()).toEqual({ top: 0, bottom: 1 });
    });
  });

  describe("unmount", () => {
    it("should draw no more frames and free the program and the buffer", () => {
      const { unmount } = render(<Glow />);
      advanceTime(ONE_FRAME_MS);

      unmount();

      const { mocks } = browser.contexts[0];
      expect(jest.getTimerCount()).toBe(0);
      expect(mocks.deleteProgram).toHaveBeenCalledTimes(1);
      expect(mocks.deleteBuffer).toHaveBeenCalledTimes(1);
      expect(browser.isObservingSize).toBe(false);
      expect(browser.mediaListeners).toHaveLength(0);
    });
  });
});
