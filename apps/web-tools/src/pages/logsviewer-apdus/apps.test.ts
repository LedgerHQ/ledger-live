import { parseApdu, parseResponse } from "./apdu";
import { createAppAliases, createAppTracker, type AppObservation } from "./apps";
import { appAndVersionResponse, openAppApdu } from "./fixtures/logBuilders";
import { CURRENCIES_FIXTURE } from "./fixtures/registryFixture";
import type { ApduCommandEntry, ApduLayer } from "./types";

const DASHBOARD_NAMES = new Set(["BOLOS"]);
const isDashboard = (name?: string) => name !== undefined && DASHBOARD_NAMES.has(name);

function observation(
  request: string,
  response: string,
  entries: ApduCommandEntry[] = [],
  layer: ApduLayer = "os",
): AppObservation {
  return { apdu: parseApdu(request), response: parseResponse(response), entries, layer };
}

const LIBRARY_ENTRY: ApduCommandEntry = {
  name: "signCoinTransaction",
  origin: "hw-app-exchange",
  triggersDisconnection: true,
};

describe("createAppTracker", () => {
  it("should start unknown when no exchange was seen", () => {
    expect(createAppTracker(isDashboard).before("s1")).toEqual({ certainty: "unknown" });
  });

  it("should observe the app name when getAppAndVersion succeeds", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    expect(tracker.before("s1")).toMatchObject({ name: "Ethereum", certainty: "observed" });
  });

  it("should keep the app version of getAppAndVersion in the observed state", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    expect(tracker.before("s1")).toEqual({
      name: "Ethereum",
      version: "1.13.0",
      certainty: "observed",
    });
    expect(tracker.before("s2")).toEqual({
      name: "Ethereum",
      version: "1.13.0",
      certainty: "assumed",
    });
  });

  it("should report the OS version once the dashboard answered getAppAndVersion", () => {
    const tracker = createAppTracker(isDashboard);
    expect(tracker.osVersion()).toBeUndefined();
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    expect(tracker.osVersion()).toBeUndefined();
    tracker.after("s1", observation("b001000000", appAndVersionResponse("BOLOS", "1.1.0")));
    expect(tracker.osVersion()).toBe("1.1.0");
    tracker.after("s1", observation("b0a7000000", "9000"));
    expect(tracker.osVersion()).toBe("1.1.0");
  });

  it("should return the app an exchange observed and nothing for other exchanges", () => {
    const tracker = createAppTracker(isDashboard);
    expect(
      tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0"))),
    ).toEqual({ name: "Exchange", version: "4.0.0", certainty: "observed" });
    expect(tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"))).toBe(
      undefined,
    );
    expect(tracker.after("s1", observation("b0a7000000", "9000"))).toEqual({
      name: "BOLOS",
      certainty: "observed",
    });
    expect(tracker.after("s1", observation(openAppApdu("Solana"), "9000"))).toEqual({
      name: "Solana",
      certainty: "observed",
    });
    expect(tracker.after("s1", observation("e006000000", "6985"))).toBe(undefined);
  });

  it("should ignore getAppAndVersion when the format byte is not 1", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", "0203aabbcc9000"));
    expect(tracker.before("s1")).toEqual({ certainty: "unknown" });
  });

  it("should switch to the dashboard when closeApp succeeds", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    tracker.after("s1", observation("b0a7000000", "9000"));
    expect(tracker.before("s1")).toEqual({ name: "BOLOS", certainty: "observed" });
  });

  it("should open the app when openApp succeeds from an unknown state", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation(openAppApdu("Solana"), "9000"));
    expect(tracker.before("s1")).toEqual({ name: "Solana", certainty: "observed" });
  });

  it("should open the app when openApp succeeds from the dashboard", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("BOLOS", "1.1.0")));
    tracker.after("s1", observation(openAppApdu("Ethereum"), "9000"));
    expect(tracker.before("s1")).toEqual({ name: "Ethereum", certainty: "observed" });
  });

  it("should keep the app when an E0 D8 succeeds inside an app", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    tracker.after("s1", observation(openAppApdu("Solana"), "9000", [], "app"));
    expect(tracker.before("s1")).toEqual({
      name: "Ethereum",
      version: "1.13.0",
      certainty: "observed",
    });
  });

  it("should leave the state unchanged when the response is not 9000", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation(openAppApdu("Solana"), "6807"));
    expect(tracker.before("s1")).toEqual({ certainty: "unknown" });
  });

  it("should leave the state unchanged when the request could not be parsed", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", { response: parseResponse("9000"), entries: [], layer: "unknown" });
    expect(tracker.before("s1")).toEqual({ certainty: "unknown" });
  });

  it("should inherit the last known app as assumed when a new session starts", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.before("s1");
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Ethereum", "1.13.0")));
    expect(tracker.before("s2")).toEqual({
      name: "Ethereum",
      version: "1.13.0",
      certainty: "assumed",
    });
  });

  it("should stay unknown when a new session starts before any app was known", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.before("s1");
    expect(tracker.before("s2")).toEqual({ certainty: "unknown" });
  });

  it("should enter library mode when an app command triggers a disconnection", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"));
    expect(tracker.before("s1")).toEqual({
      name: "Exchange",
      library: "Exchange",
      version: "4.0.0",
      certainty: "observed",
    });
  });

  it("should keep library mode in a new session when getAppAndVersion reports the host", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.before("s1");
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"));
    expect(tracker.before("s2")).toEqual({
      name: "Exchange",
      library: "Exchange",
      version: "4.0.0",
      certainty: "assumed",
    });
    tracker.after("s2", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    expect(tracker.before("s2")).toEqual({
      name: "Exchange",
      library: "Exchange",
      version: "4.0.0",
      certainty: "observed",
    });
  });

  it("should leave library mode when getAppAndVersion reports another app", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"));
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Solana", "1.4.0")));
    expect(tracker.before("s1")).toEqual({
      name: "Solana",
      version: "1.4.0",
      certainty: "observed",
    });
  });

  it("should leave library mode when closeApp succeeds", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"));
    tracker.after("s1", observation("b0a7000000", "9000"));
    expect(tracker.before("s1")).toEqual({ name: "BOLOS", certainty: "observed" });
  });

  it("should ignore a disconnecting command when it runs on the OS layer", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("b001000000", appAndVersionResponse("Exchange", "4.0.0")));
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "os"));
    expect(tracker.before("s1")).toEqual({
      name: "Exchange",
      version: "4.0.0",
      certainty: "observed",
    });
  });

  it("should ignore a disconnecting command when no app is known", () => {
    const tracker = createAppTracker(isDashboard);
    tracker.after("s1", observation("e00a000000", "9000", [LIBRARY_ENTRY], "app"));
    expect(tracker.before("s1")).toEqual({ certainty: "unknown" });
  });
});

describe("createAppAliases", () => {
  const aliasApp = createAppAliases(CURRENCIES_FIXTURE, new Set(["Bitcoin", "Ethereum"]));

  it("should return the name itself when the registry knows the app", () => {
    expect(aliasApp("Ethereum")).toBe("Ethereum");
  });

  it("should return the base app when a clone app shares its family", () => {
    expect(aliasApp("Litecoin")).toBe("Bitcoin");
    expect(aliasApp("Ethereum Classic")).toBe("Ethereum");
  });

  it("should return the same answer when asked twice", () => {
    expect(aliasApp("Litecoin")).toBe("Bitcoin");
    expect(aliasApp("Litecoin")).toBe("Bitcoin");
  });

  it("should return undefined when no currency uses that app", () => {
    expect(aliasApp("Polkadot")).toBeUndefined();
  });

  it("should return undefined when the family maps to no registry app", () => {
    expect(aliasApp("Solana")).toBeUndefined();
  });

  it("should return undefined when several registry apps share the family", () => {
    const ambiguous = createAppAliases(
      [...CURRENCIES_FIXTURE, { family: "bitcoin", managerAppName: "Bitcoin Test" }],
      new Set(["Bitcoin", "Bitcoin Test"]),
    );
    expect(ambiguous("Litecoin")).toBeUndefined();
  });
});
