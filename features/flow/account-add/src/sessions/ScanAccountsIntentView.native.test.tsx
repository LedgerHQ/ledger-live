import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import { ScanAccountsIntentView } from "./ScanAccountsIntentView";

type JobState = ScanAccountsIntentJobState<ScannedAccount>;

const items = (count: number) => Array.from({ length: count }, () => ({}) as ScannedAccount);

function setup(jobState: JobState | undefined) {
  const onStop = jest.fn();
  render(
    <ScanAccountsIntentView
      jobState={jobState}
      extraProps={{
        title: "Scanning",
        foundLabel: count => `${count} found`,
        stopLabel: "Stop",
        onStop,
        onGateCancel: jest.fn(),
      }}
    />,
  );
  return { onStop };
}

describe("the scan view", () => {
  it("shows only the title before the job reports", () => {
    setup(undefined);

    expect(screen.getByText("Scanning")).toBeTruthy();
    expect(screen.queryByText(/found/)).toBeNull();
    expect(screen.queryByTestId("add-account-stop")).toBeNull();
  });

  it("offers to stop before the first account is found", () => {
    setup({ type: "scanning", items: [], stop: jest.fn() });

    expect(screen.queryByText(/found/)).toBeNull();
    expect(screen.getByTestId("add-account-stop")).toBeTruthy();
  });

  it("counts accounts as they are found", () => {
    setup({ type: "scanning", items: items(1), stop: jest.fn() });

    expect(screen.getByText("1 found")).toBeTruthy();
  });

  it("stops the scan and tells the flow", () => {
    const stop = jest.fn();
    const { onStop } = setup({ type: "scanning", items: items(3), stop });

    expect(screen.getByText("3 found")).toBeTruthy();
    fireEvent.press(screen.getByTestId("add-account-stop"));

    expect(stop).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("keeps the count and drops stop once the scan is done", () => {
    setup({ type: "done", items: items(2) });

    expect(screen.getByText("2 found")).toBeTruthy();
    expect(screen.queryByTestId("add-account-stop")).toBeNull();
  });

  it("keeps the accounts found before an error and drops stop", () => {
    setup({ type: "error", error: new Error("boom"), items: items(2) });

    expect(screen.getByText("2 found")).toBeTruthy();
    expect(screen.queryByTestId("add-account-stop")).toBeNull();
  });
});
