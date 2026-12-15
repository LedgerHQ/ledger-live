import { track, trackPage } from "@shared/analytics";
import { createAddAccountTracking, NEW_ADD_ACCOUNT_FLOW } from "./addAccountTracking";
import type { AddAccountTrackingNames } from "./trackingNames.types";

jest.mock("@shared/analytics", () => ({ track: jest.fn(), trackPage: jest.fn() }));

const names: AddAccountTrackingNames = {
  flow: "Add flow",
  scanningPage: "scanning",
  foundPage: "found",
  cannotAddPage: "cannot add",
  scanButtonPage: "scan buttons",
  buttons: { stop: "Stop", continue: "Go", back: "Back", rescan: "Again" },
};

describe("the add account tracking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sends a page with the flow, its source and the new flow marker", () => {
    createAddAccountTracking("swap", names).scanning();

    expect(trackPage).toHaveBeenCalledWith(
      {
        category: "scanning",
        props: { flow: "Add flow", addAccountFlow: NEW_ADD_ACCOUNT_FLOW, source: "swap" },
      },
      { updateRoutes: true, refreshSource: true },
    );
  });

  it("adds the reason to the cannot add page", () => {
    createAddAccountTracking("swap", names).cannotAdd("ALREADY_EMPTY_ACCOUNT");

    expect(trackPage).toHaveBeenCalledWith(
      {
        category: "cannot add",
        props: {
          flow: "Add flow",
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
          source: "swap",
          reason: "ALREADY_EMPTY_ACCOUNT",
        },
      },
      { updateRoutes: true, refreshSource: true },
    );
  });

  it.each([
    ["stop", "Stop"],
    ["continue", "Go"],
    ["back", "Back"],
    ["rescan", "Again"],
  ] as const)("sends the %s button under its own name", (button, name) => {
    createAddAccountTracking("swap", names).button(button);

    expect(track).toHaveBeenCalledWith("button_clicked", {
      flow: "Add flow",
      addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      button: name,
      page: "scan buttons",
    });
  });

  it.each(["back", "rescan"] as const)(
    "sends the %s button under the cannot add page once it is the current page",
    button => {
      const tracking = createAddAccountTracking("swap", names);
      tracking.scanning();
      tracking.cannotAdd("NO_ASSOCIATED_ACCOUNTS");

      tracking.button(button);

      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ page: "cannot add" }),
      );
    },
  );

  it.each(["back", "rescan"] as const)(
    "sends the %s button under the found page once it is the current page",
    button => {
      const tracking = createAddAccountTracking("swap", names);
      tracking.found();

      tracking.button(button);

      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ page: "found" }),
      );
    },
  );

  it.each(["stop", "continue"] as const)(
    "keeps the %s button under the scan buttons page after a cannot add page",
    button => {
      const tracking = createAddAccountTracking("swap", names);
      tracking.cannotAdd("NO_ASSOCIATED_ACCOUNTS");

      tracking.button(button);

      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ page: "scan buttons" }),
      );
    },
  );

  it("sends no source on a button, like today", () => {
    createAddAccountTracking("swap", names).button("stop");

    expect(jest.mocked(track).mock.calls[0]?.[1]).not.toHaveProperty("source");
  });

  it("sends the rejection on the device with the model and the connection", () => {
    createAddAccountTracking("swap", names).rejectedOnDevice({ modelId: "stax", transport: "ble" });

    expect(track).toHaveBeenCalledWith("add_account_rejected_on_device", {
      flow: "Add flow",
      addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
      page: "found",
      modelId: "stax",
      connectionType: "ble",
    });
  });
});
