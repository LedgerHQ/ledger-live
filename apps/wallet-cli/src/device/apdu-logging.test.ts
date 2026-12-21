import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { LogLevel } from "@ledgerhq/device-management-kit";
import { GLOBAL_FLAGS } from "@bunli/core";
import { configureApduLogging, getDmkLogLevel, WalletCliDmkLogger } from "./apdu-logging";

afterEach(() => {
  configureApduLogging([]);
});

describe("APDU logging", () => {
  it("registers an opt-in global flag", () => {
    expect(
      (GLOBAL_FLAGS as Record<string, { description?: string }>)["apdu-logs"]?.description,
    ).toContain("sensitive data");
  });

  it("keeps DMK debug logs disabled by default", () => {
    configureApduLogging([]);
    expect(getDmkLogLevel()).toBe(LogLevel.Warning);
  });

  it("enables DMK debug logs with --apdu-logs", () => {
    configureApduLogging(["--apdu-logs"]);
    expect(getDmkLogLevel()).toBe(LogLevel.Debug);
  });

  it("writes only DMK debug logs to stderr", () => {
    const write = spyOn(process.stderr, "write").mockImplementation(() => true);
    const logger = new WalletCliDmkLogger(LogLevel.Debug);

    logger.log(LogLevel.Info, "Connected", { tag: "[DMK]", timestamp: 0 });
    logger.log(LogLevel.Debug, "[exchange] => e001000000", {
      tag: "[DMK]",
      timestamp: 0,
    });

    expect(write).toHaveBeenCalledTimes(1);
    expect(write).toHaveBeenCalledWith("DMK[DMK] [exchange] => e001000000\n");
    write.mockRestore();
  });
});
