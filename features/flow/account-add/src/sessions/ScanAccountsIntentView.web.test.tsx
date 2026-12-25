import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { ScanAccountsIntentView } from "./ScanAccountsIntentView";
import { createScanGate, type ScanGate } from "./scanGate";

function setup(gate?: ScanGate) {
  const onGateCancel = jest.fn();
  const { container } = render(
    <ScanAccountsIntentView
      jobState={{ type: "scanning", items: [], stop: jest.fn() }}
      extraProps={{ gate, onGateCancel }}
    />,
  );
  return { container, onGateCancel };
}

describe("the scan view", () => {
  it("shows nothing without a gate, since the flow shows the scan on its own page", () => {
    const { container } = setup();

    expect(container.innerHTML).toBe("");
  });

  describe("with a gate before the scan", () => {
    const Gate = ({ onAllow, onCancel }: { onAllow: () => void; onCancel: () => void }) => (
      <div>
        <button onClick={onAllow}>Allow</button>
        <button onClick={onCancel}>Refuse</button>
      </div>
    );

    it("shows the gate until it is allowed, then nothing", () => {
      const gate = createScanGate(Gate);
      const { container } = setup(gate);

      fireEvent.click(screen.getByText("Allow"));

      expect(gate.isAllowed()).toBe(true);
      expect(container.innerHTML).toBe("");
    });

    it("tells the flow when the gate is refused", () => {
      const { onGateCancel } = setup(createScanGate(Gate));

      fireEvent.click(screen.getByText("Refuse"));

      expect(onGateCancel).toHaveBeenCalledTimes(1);
    });

    it("does not show a gate that was already allowed", () => {
      const gate = createScanGate(Gate);
      gate.allow();
      setup(gate);

      expect(screen.queryByText("Allow")).toBeNull();
    });
  });
});
