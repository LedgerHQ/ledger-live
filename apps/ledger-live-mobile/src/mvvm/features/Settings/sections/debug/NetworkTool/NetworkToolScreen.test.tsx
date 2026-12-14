import React from "react";
import { of } from "rxjs";
import { render, screen } from "@tests/test-renderer";
import { NetworkToolScreen } from "./NetworkToolScreen";

jest.mock("@ledgerhq/live-common/network-troubleshooting/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/network-troubleshooting/index"),
  troubleshootOverObservable: () =>
    of({
      type: "init",
      all: [
        { title: "Explorers", status: "success" },
        { title: "Websockets", status: "error" },
      ],
    }),
}));

describe("NetworkToolScreen", () => {
  it("explains the screen and lists each check", () => {
    render(<NetworkToolScreen />);

    expect(screen.getByText(/testing we can access our explorers/)).toBeOnTheScreen();
    expect(screen.getByText("Explorers")).toBeOnTheScreen();
    expect(screen.getByText("Websockets")).toBeOnTheScreen();
  });
});
