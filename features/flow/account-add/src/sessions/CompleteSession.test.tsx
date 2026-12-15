import React from "react";
import { render, screen } from "@testing-library/react";
import { CompleteSession } from "./CompleteSession";
import type { CompleteIntent } from "./createCompleteIntent";

const mockSession = jest.fn();

jest.mock("@features/platform-device-intent-session", () => ({
  useDeviceIntentSession: (...args: unknown[]) => mockSession(...args),
}));

describe("the completion session", () => {
  beforeEach(() => {
    mockSession.mockReset();
  });

  it("renders the executor once setup is ready", () => {
    mockSession.mockReturnValue({ enabled: true });
    render(
      <CompleteSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as CompleteIntent}
        Executor={({ sourceFlow }) => <div>{sourceFlow}</div>}
        lock={<div>lock</div>}
        onUserCancel={() => undefined}
        onSetupFailed={() => undefined}
      />,
    );

    expect(screen.getByText("swap")).toBeTruthy();
  });

  it("tells the flow when the user cancels", () => {
    const onUserCancel = jest.fn();
    mockSession.mockImplementation(({ onExit }: { onExit: (outcome: string) => void }) => {
      onExit("cancelled");
      return undefined;
    });

    render(
      <CompleteSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as CompleteIntent}
        Executor={() => null}
        lock={null}
        onUserCancel={onUserCancel}
        onSetupFailed={() => undefined}
      />,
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
      <CompleteSession
        sourceFlow="swap"
        buildSetupInput={async () => undefined}
        intent={{} as CompleteIntent}
        Executor={() => null}
        lock={null}
        onUserCancel={() => undefined}
        onSetupFailed={onSetupFailed}
      />,
    );

    expect(onSetupFailed).toHaveBeenCalledTimes(1);
  });
});
