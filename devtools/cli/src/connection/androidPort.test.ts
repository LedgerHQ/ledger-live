import { parseAdbDevices } from "./androidPort.ts";

describe("parseAdbDevices", () => {
  it("GIVEN ready and unauthorized devices, WHEN they are parsed, THEN it should keep the ready ones", () => {
    // GIVEN
    const output = "List of devices attached\nPIXEL\tdevice\nLOCKED\tunauthorized\n\n";

    // WHEN / THEN
    expect(parseAdbDevices(output)).toEqual(["PIXEL"]);
  });
});
