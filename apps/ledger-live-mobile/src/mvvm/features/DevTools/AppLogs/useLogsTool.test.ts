import { log } from "@ledgerhq/logs";
import { renderHook } from "@tests/test-renderer";
import logReport from "~/log-report";
import { useLogsTool } from "./useLogsTool";

const mockExportLogs = jest.fn();
jest.mock("~/components/useExportLogs", () => ({
  __esModule: true,
  default: () => mockExportLogs,
}));

describe("useLogsTool", () => {
  beforeAll(() => logReport.logReportInit());

  it("follows the logs the app would export", () => {
    const { result } = renderHook(() => useLogsTool());
    const { live } = result.current;
    const onChange = jest.fn();
    const unsubscribe = live?.subscribe(onChange);

    log("test", "first");
    log("ble-frame", "never kept");
    log("test", "second");

    expect(onChange).toHaveBeenCalledTimes(2);
    expect(live?.getSnapshot().logs).toEqual([
      expect.objectContaining({ message: "second" }),
      expect.objectContaining({ message: "first" }),
    ]);

    unsubscribe?.();
    log("test", "third");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("exports with the app's own export", () => {
    const { result } = renderHook(() => useLogsTool());
    result.current.onExport?.();
    expect(mockExportLogs).toHaveBeenCalled();
  });
});
