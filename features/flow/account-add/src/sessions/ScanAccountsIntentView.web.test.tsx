import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ScanAccountsIntentJobState } from "@features/platform-intent-scan-accounts";
import type { ScannedAccount } from "@features/platform-account-discovery";
import { ScanAccountsIntentView } from "./ScanAccountsIntentView";
import { createScanGate, type ScanGate } from "./scanGate";

type JobState = ScanAccountsIntentJobState<ScannedAccount>;

const items = (count: number) => Array.from({ length: count }, () => ({}) as ScannedAccount);

function setup(jobState: JobState | undefined, gate?: ScanGate) {
  const onStop = jest.fn();
  const onGateCancel = jest.fn();
  render(
    <ScanAccountsIntentView
      jobState={jobState}
      extraProps={{
        title: "Scanning",
        foundLabel: count => `${count} found`,
        stopLabel: "Stop",
        onStop,
        gate,
        onGateCancel,
      }}
    />,
  );
  return { onStop, onGateCancel };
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
    fireEvent.click(screen.getByTestId("add-account-stop"));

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

  describe("with a gate before the scan", () => {
    const Gate = ({ onAllow, onCancel }: { onAllow: () => void; onCancel: () => void }) => (
      <div>
        <button onClick={onAllow}>Allow</button>
        <button onClick={onCancel}>Refuse</button>
      </div>
    );

    it("shows the gate in place of the scan until it is allowed", () => {
      const gate = createScanGate(Gate);
      setup({ type: "scanning", items: [], stop: jest.fn() }, gate);

      expect(screen.queryByTestId("add-account-scanning")).toBeNull();
      fireEvent.click(screen.getByText("Allow"));

      expect(gate.isAllowed()).toBe(true);
      expect(screen.getByTestId("add-account-scanning")).toBeTruthy();
    });

    it("tells the flow when the gate is refused", () => {
      const { onGateCancel } = setup(undefined, createScanGate(Gate));

      fireEvent.click(screen.getByText("Refuse"));

      expect(onGateCancel).toHaveBeenCalledTimes(1);
    });

    it("does not show a gate that was already allowed", () => {
      const gate = createScanGate(Gate);
      gate.allow();
      setup(undefined, gate);

      expect(screen.queryByText("Allow")).toBeNull();
      expect(screen.getByTestId("add-account-scanning")).toBeTruthy();
    });
  });
});
