import { ipcRenderer, webFrame } from "electron";
import { CHANNELS } from "~/bridge/contract";
import { shell as shellBridge, system } from "./system";

jest.mock("electron", () => ({
  ipcRenderer: { send: jest.fn(), invoke: jest.fn() },
  webFrame: { setVisualZoomLevelLimits: jest.fn(), getResourceUsage: jest.fn() },
}));

describe("preload system bridge", () => {
  it("should send external links on their channel", () => {
    shellBridge.openExternal("https://ledger.com");

    expect(ipcRenderer.send).toHaveBeenCalledWith(CHANNELS.openExternal, "https://ledger.com");
  });

  it("should ask main whether the clipboard matches", async () => {
    jest.mocked(ipcRenderer.invoke).mockResolvedValue(true);

    await expect(system.clipboardMatchesText("0xabc")).resolves.toBe(true);
    expect(ipcRenderer.invoke).toHaveBeenCalledWith(CHANNELS.clipboardMatchesText, "0xabc");
  });

  it("should ask main for the explorer status of a url", async () => {
    jest.mocked(ipcRenderer.invoke).mockResolvedValue(403);

    await expect(system.fetchExplorerStatus("https://explorer.test/api")).resolves.toBe(403);
    expect(ipcRenderer.invoke).toHaveBeenCalledWith(
      CHANNELS.explorerStatus,
      "https://explorer.test/api",
    );
  });

  it("should set the zoom limits on the web frame", () => {
    system.setVisualZoomLevelLimits(1, 3);

    expect(webFrame.setVisualZoomLevelLimits).toHaveBeenCalledWith(1, 3);
  });

  it("should send the window background color to main", () => {
    system.setWindowBackgroundColor("#131214");

    expect(ipcRenderer.send).toHaveBeenCalledWith(CHANNELS.setBackgroundColor, "#131214");
  });

  it("should return the web frame resource usage", () => {
    const usage = { images: { count: 1 } } as unknown as Electron.ResourceUsage;
    jest.mocked(webFrame.getResourceUsage).mockReturnValue(usage);

    expect(system.getResourceUsage()).toBe(usage);
  });
});
