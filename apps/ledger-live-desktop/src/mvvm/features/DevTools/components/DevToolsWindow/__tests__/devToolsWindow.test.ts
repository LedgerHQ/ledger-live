import { getDevToolsWindow, openDevToolsWindow, subscribeDevToolsWindow } from "../devToolsWindow";

const createPopup = () => {
  const popupDocument = document.implementation.createHTMLDocument("");
  const popupWindow = new EventTarget();
  return Object.assign(popupWindow, {
    document: popupDocument,
    closed: false,
    focus: jest.fn(),
    close: jest.fn(() => popupWindow.dispatchEvent(new Event("pagehide"))),
  });
};

describe("devToolsWindow", () => {
  let popup: ReturnType<typeof createPopup>;
  let openSpy: jest.SpyInstance;

  beforeEach(() => {
    popup = createPopup();
    openSpy = jest.spyOn(window, "open").mockImplementation(() => popup as unknown as Window);
  });

  afterEach(() => {
    getDevToolsWindow()?.close();
    openSpy.mockRestore();
  });

  it("opens a named blank popup and notifies subscribers", () => {
    const listener = jest.fn();
    const unsubscribe = subscribeDevToolsWindow(listener);

    openDevToolsWindow();

    expect(openSpy).toHaveBeenCalledWith("about:blank", "ledger-devtools", "width=1100,height=800");
    expect(getDevToolsWindow()).toBe(popup);
    expect(popup.document.title).toBe("Ledger Wallet DevTools");
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("copies the host styles and theme class into the popup", () => {
    const style = document.createElement("style");
    style.textContent = ".devtools-test { color: red; }";
    document.head.appendChild(style);
    document.documentElement.className = "dark";
    try {
      openDevToolsWindow();

      expect(popup.document.head.innerHTML).toContain(".devtools-test");
      expect(popup.document.documentElement.className).toBe("dark");
    } finally {
      style.remove();
      document.documentElement.className = "";
    }
  });

  it("resolves copied font urls against the app window location", () => {
    openDevToolsWindow();

    expect(popup.document.head.querySelector("base")?.href).toBe(document.baseURI);
  });

  it("opens even when the app window has CSS-connected fonts", () => {
    const cssConnectedFont = { family: "Inter" };
    const popupFonts = {
      add: jest.fn(() => {
        throw new DOMException("CSS-connected font", "InvalidModificationError");
      }),
    };
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        forEach: (callback: (font: typeof cssConnectedFont) => void) => callback(cssConnectedFont),
      },
    });
    Object.defineProperty(popup.document, "fonts", { configurable: true, value: popupFonts });
    try {
      openDevToolsWindow();

      expect(getDevToolsWindow()).toBe(popup);
    } finally {
      Reflect.deleteProperty(document, "fonts");
    }
  });

  it("focuses the existing popup instead of opening another one", () => {
    openDevToolsWindow();
    openDevToolsWindow();

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(popup.focus).toHaveBeenCalledTimes(1);
  });

  it("forgets the popup once it is closed", () => {
    openDevToolsWindow();

    popup.close();

    expect(getDevToolsWindow()).toBeNull();
  });
});
