import { openBrowserAsync } from "expo-web-browser";
import { openInAppBrowser } from "@shared/linking/native";

jest.mock("expo-web-browser", () => ({
  openBrowserAsync: jest.fn(),
  WebBrowserPresentationStyle: {
    FULL_SCREEN: "fullScreen",
    PAGE_SHEET: "pageSheet",
    FORM_SHEET: "formSheet",
    CURRENT_CONTEXT: "currentContext",
    OVER_FULL_SCREEN: "overFullScreen",
    OVER_CURRENT_CONTEXT: "overCurrentContext",
    POPOVER: "popover",
    AUTOMATIC: "automatic",
  },
}));

describe("openInAppBrowser", () => {
  it("opens the url in the browser kept inside the app task", async () => {
    await openInAppBrowser("https://www.ledger.com");

    expect(openBrowserAsync).toHaveBeenCalledWith("https://www.ledger.com", { createTask: false });
  });

  it("forwards any option of the browser", async () => {
    await openInAppBrowser("https://www.ledger.com", {
      enableBarCollapsing: true,
      toolbarColor: "#000000",
      dismissButtonStyle: "close",
    });

    expect(openBrowserAsync).toHaveBeenCalledWith("https://www.ledger.com", {
      createTask: false,
      enableBarCollapsing: true,
      toolbarColor: "#000000",
      dismissButtonStyle: "close",
    });
  });

  it.each([
    "fullScreen",
    "pageSheet",
    "formSheet",
    "currentContext",
    "overFullScreen",
    "overCurrentContext",
    "popover",
    "automatic",
  ] as const)("adapts the %s presentation style to the browser", async presentationStyle => {
    await openInAppBrowser("https://www.ledger.com", { presentationStyle });

    expect(openBrowserAsync).toHaveBeenCalledWith("https://www.ledger.com", {
      createTask: false,
      presentationStyle,
    });
  });

  it("lets the caller replace the default of the app task", async () => {
    await openInAppBrowser("https://www.ledger.com", { createTask: true });

    expect(openBrowserAsync).toHaveBeenCalledWith("https://www.ledger.com", { createTask: true });
  });

  it("rejects when the browser cannot open", async () => {
    jest.mocked(openBrowserAsync).mockRejectedValueOnce(new Error("no browser"));

    await expect(openInAppBrowser("https://www.ledger.com")).rejects.toThrow("no browser");
  });
});
