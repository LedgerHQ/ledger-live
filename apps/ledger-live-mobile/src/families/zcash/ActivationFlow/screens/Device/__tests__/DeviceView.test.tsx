import React from "react";
import { render } from "@tests/test-renderer";
import { DeviceView } from "../DeviceView";
import type { DeviceViewModel } from "../useDeviceViewModel";

const mockScreenMounts: string[] = [];

jest.mock("@shared/analytics-react", () => {
  const { useState } = jest.requireActual("react");
  return {
    ...jest.requireActual("@shared/analytics-react"),
    TrackScreen: ({ name }: { name: string }) => {
      // Runs once per mount: a reused instance with new props adds nothing.
      useState(() => mockScreenMounts.push(name));
      return null;
    },
  };
});
jest.mock("~/components/SelectDevice2", () => () => null);
jest.mock("~/components/DeviceActionModal", () => () => null);
jest.mock("~/components/GenericErrorView", () => () => null);

const viewModel = (error: Error | null) =>
  ({
    t: (key: string) => key,
    theme: "light",
    action: {},
    request: {},
    device: undefined,
    exportDevice: null,
    exporting: false,
    error,
    onSelectDevice: jest.fn(),
    onAppResult: jest.fn(),
    onDeviceActionError: jest.fn(),
    onDeviceActionClose: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
    trackScreen: {
      category: "Export ZCash key",
      name: error ? "Step Confirmation Error" : "Step device",
    },
  }) as unknown as DeviceViewModel;

describe("DeviceView", () => {
  it("tracks the error screen as a new screen when the export fails", () => {
    const { rerender } = render(<DeviceView {...viewModel(null)} />);

    rerender(<DeviceView {...viewModel(new Error("export"))} />);

    expect(mockScreenMounts).toEqual(["Step device", "Step Confirmation Error"]);
  });
});
