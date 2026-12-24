import { act, renderHook } from "tests/testSetup";
import logger from "~/renderer/logger";
import { useLogsTool } from "./useLogsTool";

const mockExportLogs = jest.fn();
jest.mock("LLD/hooks/useExportLogs", () => ({
  useExportLogs: () => ({ handleExportLogs: mockExportLogs }),
}));

const mockOpenURL = jest.fn();
jest.mock("~/renderer/linking", () => ({
  ...jest.requireActual("~/renderer/linking"),
  openURL: (...args: unknown[]) => mockOpenURL(...args),
}));

describe("useLogsTool", () => {
  it("follows the logs of the app, newest first, without a dev build", () => {
    expect(__DEV__).toBe(false);
    const { result, rerender } = renderHook(() => useLogsTool());
    const { live } = result.current;
    const onChange = jest.fn();
    const unsubscribe = live?.subscribe(onChange);

    act(() => logger.log({ level: "info", type: "test", message: "first" }));
    act(() => logger.log({ level: "info", type: "test", message: "second" }));

    expect(onChange).toHaveBeenCalledTimes(2);
    expect(live?.getSnapshot().status).toBe("live");
    expect(live?.getSnapshot().logs.slice(0, 2)).toEqual([
      expect.objectContaining({ message: "second" }),
      expect.objectContaining({ message: "first" }),
    ]);

    unsubscribe?.();
    act(() => logger.log({ level: "info", type: "test", message: "third" }));
    expect(onChange).toHaveBeenCalledTimes(2);

    rerender();
    expect(result.current.live).toBe(live);
  });

  it("exports with the app's own export and opens links without tracking the address", () => {
    const { result } = renderHook(() => useLogsTool());

    result.current.onExport?.();
    expect(mockExportLogs).toHaveBeenCalled();

    result.current.onOpenUrl?.("https://explorer.test/address/0x0");
    expect(mockOpenURL).toHaveBeenCalledWith(
      "https://explorer.test/address/0x0",
      "OpenURL",
      {},
      { sensitive: true },
    );
  });
});
