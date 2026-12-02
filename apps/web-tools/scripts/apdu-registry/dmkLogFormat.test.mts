import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";

describe("DMK_LOG_FORMAT", () => {
  it("should hold one distinct non-empty literal per log anchor", () => {
    const anchors = Object.values(DMK_LOG_FORMAT);
    expect(anchors.every(anchor => anchor.length > 0)).toBe(true);
    expect(new Set(anchors).size).toBe(anchors.length);
  });

  it("should keep the request and response prefixes distinct from the exchange data type", () => {
    expect(DMK_LOG_FORMAT.sentPrefix).not.toBe(DMK_LOG_FORMAT.receivedPrefix);
    expect(DMK_LOG_FORMAT.sendCommandResult.startsWith(DMK_LOG_FORMAT.sendCommandPrefix)).toBe(
      true,
    );
    expect(DMK_LOG_FORMAT.sendCommandError.startsWith(DMK_LOG_FORMAT.sendCommandPrefix)).toBe(true);
  });
});
