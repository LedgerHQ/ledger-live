import React from "react";
import { Pressable, Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ScanAccountsIntentView } from "./ScanAccountsIntentView";
import { createScanGate, type ScanGate } from "./scanGate";

function setup(gate?: ScanGate) {
  const onGateCancel = jest.fn();
  const view = render(
    <ScanAccountsIntentView
      jobState={{ type: "scanning", items: [], stop: jest.fn() }}
      extraProps={{ gate, onGateCancel }}
    />,
  );
  return { view, onGateCancel };
}

describe("the scan view", () => {
  it("shows nothing without a gate, since the flow shows the scan on its own page", () => {
    const { view } = setup();

    expect(view.toJSON()).toBeNull();
  });

  describe("with a gate before the scan", () => {
    const Gate = ({ onAllow, onCancel }: { onAllow: () => void; onCancel: () => void }) => (
      <>
        <Pressable onPress={onAllow}>
          <Text>Allow</Text>
        </Pressable>
        <Pressable onPress={onCancel}>
          <Text>Refuse</Text>
        </Pressable>
      </>
    );

    it("shows the gate until it is allowed, then nothing", () => {
      const gate = createScanGate(Gate);
      const { view } = setup(gate);

      fireEvent.press(screen.getByText("Allow"));

      expect(gate.isAllowed()).toBe(true);
      expect(view.toJSON()).toBeNull();
    });

    it("tells the flow when the gate is refused", () => {
      const { onGateCancel } = setup(createScanGate(Gate));

      fireEvent.press(screen.getByText("Refuse"));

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
