import { AgentNameTooLongError } from "../errors";
import { encodeDeviceMemberName } from "./memberName";

// 3 bytes in UTF-8 each, so 70 make 210 bytes in 70 of the SDK's 80 UTF-16 code units.
const DEVICE_SIZED_NAME = "\u20AC".repeat(70);

describe("encodeDeviceMemberName", () => {
  it("should take a name of 210 bytes", () => {
    expect(encodeDeviceMemberName(DEVICE_SIZED_NAME)).toBe(DEVICE_SIZED_NAME);
  });

  it("should refuse a name the SDK takes but a Ledger device does not", () => {
    expect(() => encodeDeviceMemberName(`${DEVICE_SIZED_NAME}a`)).toThrow(AgentNameTooLongError);
  });

  it("should refuse a name longer than the SDK's cap with the same error", () => {
    expect(() => encodeDeviceMemberName(`${DEVICE_SIZED_NAME}\u20AC`)).toThrow(
      AgentNameTooLongError,
    );
  });
});
