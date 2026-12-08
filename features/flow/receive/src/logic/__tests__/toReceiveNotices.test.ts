import { RECEIVE_URLS } from "../../urls";
import { toReceiveNotices } from "../toReceiveNotices";

describe("toReceiveNotices", () => {
  it.each([
    ["utxo", "info"],
    ["taproot", "warning"],
    ["dashStaking", "warning"],
    ["tronInactiveAccount", "warning"],
    ["tezosDelegation", "info"],
    ["zcashPrivateNotEnabled", "info"],
  ] as const)("shows the %s notice as %s", (id, tone) => {
    expect(toReceiveNotices({ familyNotices: [id], canVerifyOnDevice: true })).toEqual([
      expect.objectContaining({ id, tone }),
    ]);
  });

  it("links the Tron notice to its support article", () => {
    expect(
      toReceiveNotices({ familyNotices: ["tronInactiveAccount"], canVerifyOnDevice: true }),
    ).toEqual([expect.objectContaining({ learnMoreUrl: RECEIVE_URLS.tronInactiveAccount })]);
  });

  it("gives the Hedera association notice a gate action and its support article", () => {
    expect(
      toReceiveNotices({ familyNotices: ["hederaTokenAssociation"], canVerifyOnDevice: true }),
    ).toEqual([
      expect.objectContaining({
        id: "hederaTokenAssociation",
        tone: "info",
        gateAction: "associateToken",
        learnMoreUrl: RECEIVE_URLS.hederaTokenAssociation,
      }),
    ]);
  });

  it("gives the XRP notice a gate action", () => {
    expect(toReceiveNotices({ familyNotices: ["xrpAddToken"], canVerifyOnDevice: true })).toEqual([
      { id: "xrpAddToken", tone: "info", gateAction: "addToken" },
    ]);
  });

  it("tells, after the family notices, that the device cannot show the address", () => {
    expect(
      toReceiveNotices({ familyNotices: ["utxo"], canVerifyOnDevice: false }).map(({ id }) => id),
    ).toEqual(["utxo", "unverifiableAddress"]);
  });

  it("shows nothing for an address the device can show, without family notice", () => {
    expect(toReceiveNotices({ familyNotices: [], canVerifyOnDevice: true })).toEqual([]);
  });
});
