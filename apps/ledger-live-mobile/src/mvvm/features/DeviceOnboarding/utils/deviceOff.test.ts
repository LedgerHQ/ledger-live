import { canRetryWithoutUser } from "./deviceOff";

describe("canRetryWithoutUser", () => {
  it.each(["Unable to connect to the device", "unknown-error", "unknown"])(
    "should retry %s silently",
    error => {
      expect(canRetryWithoutUser(error)).toBe(true);
    },
  );

  it.each(["bluetooth-disabled-promptable", "ble-pairing-refused"])(
    "should wait for the user on %s",
    error => {
      expect(canRetryWithoutUser(error)).toBe(false);
    },
  );
});
