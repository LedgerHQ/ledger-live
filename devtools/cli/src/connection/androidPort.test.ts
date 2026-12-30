import { canSelectAndroid, parseAdbDevices } from "./androidPort.ts";

describe("parseAdbDevices", () => {
  it("GIVEN ready and unauthorized devices, WHEN they are parsed, THEN it should keep the ready ones", () => {
    // GIVEN
    const output = "List of devices attached\nPIXEL\tdevice\nLOCKED\tunauthorized\n\n";

    // WHEN / THEN
    expect(parseAdbDevices(output)).toEqual(["PIXEL"]);
  });
});

describe("canSelectAndroid", () => {
  it.each([
    { selector: undefined, expected: true },
    { selector: "lwm", expected: true },
    { selector: "android", expected: true },
    { selector: "lld", expected: false },
    { selector: "desktop", expected: false },
    { selector: "ios", expected: false },
    { selector: "1", expected: false },
  ])(
    "GIVEN the selector $selector, WHEN it is checked, THEN it should be $expected",
    ({ selector, expected }) => {
      // GIVEN / WHEN / THEN
      expect(canSelectAndroid(selector)).toBe(expected);
    },
  );
});
