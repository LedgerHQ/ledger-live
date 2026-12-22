import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { LogLevel } from "@ledgerhq/device-management-kit";
import { GLOBAL_FLAGS } from "@bunli/core";
import {
  configureApduLogging,
  getDmkLogLevel,
  WalletCliApduLogger,
  WalletCliDmkLogger,
} from "./apdu-logging";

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

  it("keeps DMK debug logs disabled by explicit false forms and after a separator", () => {
    for (const argv of [
      ["--apdu-logs=false"],
      ["--apdu-logs", "false"],
      ["--no-apdu-logs"],
      ["--", "--apdu-logs"],
    ]) {
      configureApduLogging(argv);
      expect(getDmkLogLevel()).toBe(LogLevel.Warning);
    }
  });

  it("writes warning diagnostics to stderr", () => {
    const write = spyOn(process.stderr, "write").mockImplementation(() => true);
    const logger = new WalletCliDmkLogger();

    logger.log(LogLevel.Warning, "Connection warning", { tag: "[DMK]", timestamp: 0 });
    logger.log(LogLevel.Info, "Connected", { tag: "[DMK]", timestamp: 0 });
    logger.log(null, "Default diagnostic", { tag: "[DMK]", timestamp: 0 });

    expect(write).toHaveBeenCalledTimes(2);
    expect(write).toHaveBeenNthCalledWith(1, "DMK[DMK] Connection warning\n");
    expect(write).toHaveBeenNthCalledWith(2, "DMK[DMK] Default diagnostic\n");
    write.mockRestore();
  });

  it("writes only APDU exchange debug logs to stderr", () => {
    const write = spyOn(process.stderr, "write").mockImplementation(() => true);
    configureApduLogging(["--apdu-logs"]);
    const logger = new WalletCliApduLogger();

    logger.log(LogLevel.Debug, "[exchange] => e001000000", {
      tag: "[NodeWebUsbApduSender]",
      timestamp: 0,
    });
    logger.log(LogLevel.Debug, "[exchange] <= 9000", {
      tag: "[SpeculosTransport]",
      timestamp: 0,
    });
    logger.log(LogLevel.Debug, "Intent completed", { tag: "[DMK]", timestamp: 0 });

    expect(write).toHaveBeenCalledTimes(2);
    expect(write).toHaveBeenNthCalledWith(
      1,
      "DMK[NodeWebUsbApduSender] [exchange] => e001000000\n",
    );
    expect(write).toHaveBeenNthCalledWith(2, "DMK[SpeculosTransport] [exchange] <= 9000\n");
    write.mockRestore();
  });
});
