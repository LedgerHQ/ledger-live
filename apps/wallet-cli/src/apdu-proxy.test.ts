import { afterEach, describe, expect, it } from "bun:test";
import { createProxyLoggers } from "./apdu-proxy";
import { configureApduLogging } from "./device/apdu-logging";

afterEach(() => {
  configureApduLogging([]);
});

describe("APDU proxy logging", () => {
  it("does not write APDU exchanges by default", () => {
    configureApduLogging([]);
    const writes: string[] = [];
    const { logApdu } = createProxyLoggers(false, message => writes.push(message));

    logApdu("HTTP", "e001000000", "9000");

    expect(writes).toEqual([]);
  });

  it("does not write APDU exchanges when explicitly disabled", () => {
    configureApduLogging(["--apdu-logs=false"]);
    const writes: string[] = [];
    const { logApdu } = createProxyLoggers(false, message => writes.push(message));

    logApdu("HTTP", "e001000000", "9000");

    expect(writes).toEqual([]);
  });

  it("writes APDU exchanges only when enabled", () => {
    configureApduLogging(["--apdu-logs"]);
    const writes: string[] = [];
    const { logApdu, vlog } = createProxyLoggers(true, message => writes.push(message));

    logApdu("HTTP", "e001000000", "9000");
    vlog("APDU proxy listening on port 8435");

    expect(writes).toEqual(["[proxy] HTTP: e001000000 => 9000\n"]);
  });

  it("writes ordinary status messages regardless of APDU logging", () => {
    configureApduLogging([]);
    const writes: string[] = [];
    const { log } = createProxyLoggers(true, message => writes.push(message));

    log("APDU proxy listening on port 8435");

    expect(writes).toEqual(["[proxy] APDU proxy listening on port 8435\n"]);
  });
});
