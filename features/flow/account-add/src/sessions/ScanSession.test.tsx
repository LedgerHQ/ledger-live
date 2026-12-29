import React from "react";
import { render, screen } from "@testing-library/react";
import { ScanSession } from "./ScanSession";
import { I18nWrapper } from "../__tests__/i18nWrapper";
import type { ScanIntent } from "./createScanIntent";

const mockSession = jest.fn();

jest.mock("@features/platform-device-intent-session", () => ({
  useDeviceIntentSession: (...args: unknown[]) => mockSession(...args),
}));

describe("the scan session", () => {
  beforeEach(() => {
    mockSession.mockReset();
  });

  it("renders the executor once setup is ready", () => {
    mockSession.mockReturnValue({ enabled: true });
    render(
      <ScanSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as ScanIntent}
        Executor={({ sourceFlow }) => <div>{sourceFlow}</div>}
        hidden={false}
        onUserCancel={() => undefined}
        onSetupFailed={() => undefined}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByText("swap")).toBeTruthy();
  });

  it("asks the executor to hide while the flow shows its own page", () => {
    mockSession.mockReturnValue({ enabled: true });
    render(
      <ScanSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as ScanIntent}
        Executor={({ hidden }) => <div>{hidden ? "hidden" : "shown"}</div>}
        hidden
        onUserCancel={() => undefined}
        onSetupFailed={() => undefined}
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByText("hidden")).toBeTruthy();
  });

  it("tells the flow when the user cancels", () => {
    const onUserCancel = jest.fn();
    mockSession.mockImplementation(({ onExit }: { onExit: (outcome: string) => void }) => {
      onExit("cancelled");
      return undefined;
    });

    render(
      <ScanSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as ScanIntent}
        Executor={() => null}
        hidden={false}
        onUserCancel={onUserCancel}
        onSetupFailed={() => undefined}
      />,
      { wrapper: I18nWrapper },
    );

    expect(onUserCancel).toHaveBeenCalledTimes(1);
  });

  it("tells the flow when setup fails", () => {
    const onSetupFailed = jest.fn();
    mockSession.mockImplementation(({ onExit }: { onExit: (outcome: string) => void }) => {
      onExit("setup-failed");
      return undefined;
    });

    render(
      <ScanSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as ScanIntent}
        Executor={() => null}
        hidden={false}
        onUserCancel={() => undefined}
        onSetupFailed={onSetupFailed}
      />,
      { wrapper: I18nWrapper },
    );

    expect(onSetupFailed).toHaveBeenCalledTimes(1);
  });
});
