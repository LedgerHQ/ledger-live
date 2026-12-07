import Share from "react-native-share";
import { File } from "expo-file-system";
import logger from "~/logger";
import { exportLogs } from "../exportLogs";

jest.mock("~/logger", () => ({
  __esModule: true,
  default: { critical: jest.fn() },
}));

describe("exportLogs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("writes the live app logs to a cache text file and opens the share sheet", async () => {
    const writeSpy = jest.spyOn(File.prototype, "write");

    await exportLogs({ params: { logs: "[12:00] log: hello" } });

    expect(writeSpy).toHaveBeenCalledWith("[12:00] log: hello");
    expect(Share.open).toHaveBeenCalledTimes(1);
    const options = jest.mocked(Share.open).mock.calls[0][0];
    expect(options).toMatchObject({ failOnCancel: false, saveToFiles: true, type: "text/plain" });
    expect(options.url).toMatch(/^file:\/\/\/mock\/cache\/ledgerwallet-swap-.*-logs\.txt$/);
  });

  it("rejects without sharing when the logs are not a string", async () => {
    await expect(exportLogs({ params: { logs: 42 } })).rejects.toThrow(
      "custom.exportLogs expects a logs string",
    );

    expect(Share.open).not.toHaveBeenCalled();
  });

  it("resolves without logging when the user cancels the share sheet", async () => {
    jest.mocked(Share.open).mockRejectedValueOnce({ error: { code: "ECANCELLED500" } });

    await expect(exportLogs({ params: { logs: "hello" } })).resolves.toBeUndefined();

    expect(logger.critical).not.toHaveBeenCalled();
  });

  it("logs and rejects when sharing fails, so the live app can fall back", async () => {
    const error = new Error("share failed");
    jest.mocked(Share.open).mockRejectedValueOnce(error);

    await expect(exportLogs({ params: { logs: "hello" } })).rejects.toBe(error);

    expect(logger.critical).toHaveBeenCalledWith(error);
  });

  it("opens a single share sheet when exports overlap, and settles both calls with it", async () => {
    const first = exportLogs({ params: { logs: "first" } });
    const second = exportLogs({ params: { logs: "second" } });

    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
    expect(Share.open).toHaveBeenCalledTimes(1);
  });
});
