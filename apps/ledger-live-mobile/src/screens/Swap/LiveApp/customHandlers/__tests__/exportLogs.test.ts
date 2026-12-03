import Share from "react-native-share";
import { File } from "expo-file-system";
import { exportLogs } from "../exportLogs";

describe("exportLogs", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("writes the live app logs to a text file and opens the share sheet", async () => {
    const writeSpy = jest.spyOn(File.prototype, "write");

    await exportLogs({ params: { logs: "[12:00] log: hello" } });

    expect(writeSpy).toHaveBeenCalledWith("[12:00] log: hello");
    expect(Share.open).toHaveBeenCalledTimes(1);
    const options = jest.mocked(Share.open).mock.calls[0][0];
    expect(options).toMatchObject({ failOnCancel: false, saveToFiles: true, type: "text/plain" });
    expect(options.url).toMatch(/^file:\/\/\/mock\/document\/ledgerwallet-swap-.*-logs\.txt$/);
  });

  it("rejects without sharing when the logs are not a string", async () => {
    await expect(exportLogs({ params: { logs: 42 } })).rejects.toThrow(
      "custom.exportLogs expects a logs string",
    );

    expect(Share.open).not.toHaveBeenCalled();
  });
});
