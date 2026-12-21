import type { ComponentType } from "react";

export type ScanGateComponent = ComponentType<{ onAllow: () => void; onCancel: () => void }>;

export type ScanGate = Readonly<{
  Component: ScanGateComponent;
  isAllowed: () => boolean;
  allow: () => void;
  whenAllowed: () => Promise<void>;
}>;

export function createScanGate(Component: ScanGateComponent): ScanGate {
  let allowed = false;
  let release = () => {};
  const released = new Promise<void>(resolve => {
    release = resolve;
  });
  return {
    Component,
    isAllowed: () => allowed,
    allow: () => {
      allowed = true;
      release();
    },
    whenAllowed: () => released,
  };
}
