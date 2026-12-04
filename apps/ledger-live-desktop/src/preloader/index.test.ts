import { contextBridge, ipcRenderer } from "electron";
import { CHANNELS } from "~/bridge/contract";

jest.mock("electron", () => ({
  ipcRenderer: { send: jest.fn(), invoke: jest.fn() },
  contextBridge: { exposeInMainWorld: jest.fn() },
}));
jest.mock("./bridge", () => ({
  installBridge: jest.fn(() => ({ appDirname: "/app/.webpack" })),
}));

const loadPreload = () => {
  jest.isolateModules(() => {
    require("./index");
  });
};

const loadExposedApi = (): Window["api"] => {
  loadPreload();
  expect(contextBridge.exposeInMainWorld).toHaveBeenCalledWith("api", expect.any(Object));
  const [[, api]] = jest.mocked(contextBridge.exposeInMainWorld).mock.calls;
  return api as Window["api"];
};

describe("preload", () => {
  it("should tell main the page is ready to show once the DOM is loaded", () => {
    jest.useFakeTimers();
    loadPreload();

    window.dispatchEvent(new Event("DOMContentLoaded"));
    jest.advanceTimersByTime(200);

    expect(ipcRenderer.send).toHaveBeenCalledWith(CHANNELS.readyToShow, {});
    jest.useRealTimers();
  });

  it("should expose the app folder from the main process bootstrap, not from the page url", () => {
    window.history.replaceState(null, "", "/index.html?appDirname=%2Ffrom%2Furl");

    expect(loadExposedApi().appDirname).toBe("/app/.webpack");
  });

  it("should expose the renderer reload hook through contextBridge", async () => {
    jest.mocked(ipcRenderer.invoke).mockResolvedValue(undefined);
    const api = loadExposedApi();

    await api.reloadRenderer();

    expect(ipcRenderer.invoke).toHaveBeenCalledWith(CHANNELS.reloadRenderer);
  });
});
