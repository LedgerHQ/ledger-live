import { namedError } from "../__tests__/identityTestKit";
import { isDefinitiveMembershipLoss } from "./membershipLoss";

describe("isDefinitiveMembershipLoss", () => {
  it("should be true for TrustchainEjected", () => {
    expect(isDefinitiveMembershipLoss(namedError("TrustchainEjected"))).toBe(true);
  });

  it.each([
    "You are not member of this trustchain",
    "Not a member of the trustchain",
    "not a member of trustchain abc",
    "you are not member",
  ])("should be true when the message says %j", message => {
    expect(isDefinitiveMembershipLoss(new Error(message))).toBe(true);
  });

  it.each([
    new Error("Network request failed"),
    namedError("TrustchainNotAllowed"),
    namedError("TrustchainOutdated", "stream replaced"),
  ])("should be false for the transient or other error %p", error => {
    expect(isDefinitiveMembershipLoss(error)).toBe(false);
  });

  it.each([undefined, null, "TrustchainEjected", { name: "TrustchainEjected" }])(
    "should be false when the cause %p is not an Error",
    cause => {
      expect(isDefinitiveMembershipLoss(cause)).toBe(false);
    },
  );
});
