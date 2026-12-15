import { createMockGl } from "./mockGl";

export function installFakeBrowser() {
  const browser = {
    contexts: [] as ReturnType<typeof createMockGl>[],
    hasWebGl: true,
    compileFails: false,
    isContextLostEventLate: false,
    isReduceMotion: false,
    isObservingSize: false,
    mediaListeners: [] as { query: string; listener: () => void }[],
    resize: () => {},
    setTabHidden(isHidden: boolean) {
      Object.defineProperty(document, "hidden", { value: isHidden, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    },
    setReduceMotion(isReduceMotion: boolean) {
      notifyListenersWhoseQueryFlips(() => {
        browser.isReduceMotion = isReduceMotion;
      });
    },
    setPixelRatio(pixelRatio: number) {
      notifyListenersWhoseQueryFlips(() => {
        Object.defineProperty(window, "devicePixelRatio", {
          value: pixelRatio,
          configurable: true,
        });
      });
    },
  };

  function notifyListenersWhoseQueryFlips(changeTheBrowser: () => void) {
    const matchesBefore = browser.mediaListeners.map(({ query }) => matchesMediaQuery(query));
    changeTheBrowser();
    browser.mediaListeners
      .filter(({ query }, index) => matchesMediaQuery(query) !== matchesBefore[index])
      .forEach(({ listener }) => listener());
  }

  function matchesMediaQuery(query: string): boolean {
    if (query.includes("prefers-reduced-motion")) return browser.isReduceMotion;
    if (query.includes("resolution"))
      return query === `(resolution: ${window.devicePixelRatio}dppx)`;
    return false;
  }

  const contextOfCanvas = new WeakMap<HTMLCanvasElement, ReturnType<typeof createMockGl>>();

  function createContextFor(canvas: HTMLCanvasElement) {
    const context = createMockGl();
    const { loseContext, restoreContext } = context.loseContext;
    let isRestoreAllowed = true;
    const sendContextLostEvent = () => {
      const contextLostEvent = new Event("webglcontextlost", { cancelable: true });
      canvas.dispatchEvent(contextLostEvent);
      isRestoreAllowed = contextLostEvent.defaultPrevented;
    };
    loseContext.mockImplementation(() => {
      context.setLost(true);
      if (browser.isContextLostEventLate) {
        isRestoreAllowed = false;
        setTimeout(sendContextLostEvent, 0);
      } else {
        sendContextLostEvent();
      }
    });
    restoreContext.mockImplementation(() => {
      if (!isRestoreAllowed) return;
      context.setLost(false);
      canvas.dispatchEvent(new Event("webglcontextrestored"));
    });
    if (browser.compileFails) {
      context.mocks.getShaderParameter.mockReturnValue(false);
      context.mocks.getShaderInfoLog.mockReturnValue("syntax error");
    }
    browser.contexts.push(context);
    return context;
  }

  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function getContext(
    this: HTMLCanvasElement,
    contextId: string,
  ) {
    if (contextId === "2d") return createPainterThatPaintsRgb() as unknown as RenderingContext;
    if (!browser.hasWebGl) return null;
    const context = contextOfCanvas.get(this) ?? createContextFor(this);
    contextOfCanvas.set(this, context);
    return context.gl as unknown as RenderingContext;
  });

  window.matchMedia = ((query: string) => ({
    get matches() {
      return matchesMediaQuery(query);
    },
    addEventListener: (_type: string, listener: () => void) => {
      browser.mediaListeners.push({ query, listener });
    },
    removeEventListener: (_type: string, listener: () => void) => {
      browser.mediaListeners = browser.mediaListeners.filter(
        other => other.query !== query || other.listener !== listener,
      );
    },
  })) as unknown as typeof window.matchMedia;

  window.ResizeObserver = class {
    constructor(callback: () => void) {
      browser.resize = callback;
    }
    observe() {
      browser.isObservingSize = true;
    }
    disconnect() {
      browser.isObservingSize = false;
    }
  } as unknown as typeof ResizeObserver;

  Object.defineProperty(HTMLCanvasElement.prototype, "clientWidth", {
    value: 400,
    configurable: true,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, "clientHeight", {
    value: 300,
    configurable: true,
  });
  Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });

  const realGetComputedStyle = window.getComputedStyle.bind(window);
  jest.spyOn(window, "getComputedStyle").mockImplementation(element => {
    const cssVariable = /^var\((--[\w-]+)\)$/.exec((element as HTMLElement).style.color)?.[1];
    if (!cssVariable) return realGetComputedStyle(element);
    return { color: readInheritedCssVariable(element, cssVariable) } as CSSStyleDeclaration;
  });

  return browser;
}

function readInheritedCssVariable(element: Element, cssVariable: string): string {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const value = (node as HTMLElement).style.getPropertyValue(cssVariable).trim();
    if (value) return value;
  }
  return "";
}

function createPainterThatPaintsRgb() {
  const painter = {
    fillStyle: "",
    fillRect: () => {},
    getImageData: () => {
      const [red = 0, green = 0, blue = 0] = (painter.fillStyle.match(/\d+/g) ?? []).map(Number);
      return { data: [red, green, blue, 255] };
    },
  };
  return painter;
}
