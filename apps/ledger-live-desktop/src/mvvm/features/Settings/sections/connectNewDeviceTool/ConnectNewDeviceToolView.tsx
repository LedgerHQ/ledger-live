import React, { useId } from "react";
import { Button, Switch } from "@ledgerhq/lumen-ui-react";

import { ConnectNewDevice } from "LLD/components/ConnectNewDevice";
import type { ConnectNewDeviceToolViewModel } from "./useConnectNewDeviceToolViewModel";

export function ConnectNewDeviceToolView({
  runId,
  isMockServerEnabled,
  result,
  events,
  start,
  stop,
  setMockServerEnabled,
  onConnected,
  onClose,
  onDeviceNotFound,
}: Readonly<ConnectNewDeviceToolViewModel>) {
  const mockServerLabelId = useId();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-16 px-4">
      <p className="body-2 text-muted">
        Mounts the desktop connect screen. With the mock server off, it discovers over USB (WebHID)
        and Speculos. With the mock server on, it discovers the mock server only.
      </p>

      <section className="flex w-full items-center justify-between gap-16 rounded-lg bg-surface p-16">
        <span id={mockServerLabelId} className="body-1-semi-bold text-base">
          Mock server (reloads the app)
        </span>
        <Switch
          aria-labelledby={mockServerLabelId}
          selected={isMockServerEnabled}
          onChange={setMockServerEnabled}
          data-testid="connect-new-device-tool-mock-server"
        />
      </section>

      <div className="flex gap-8">
        <Button appearance="base" size="md" onClick={start}>
          {runId === null ? "Mount ConnectNewDevice" : "Restart"}
        </Button>
        {runId === null ? null : (
          <Button appearance="gray" size="md" onClick={stop}>
            Unmount
          </Button>
        )}
      </div>

      {runId === null ? null : (
        <div className="h-560 w-full overflow-y-auto rounded-lg">
          <ConnectNewDevice
            key={runId}
            onConnected={onConnected}
            onClose={onClose}
            onDeviceNotFound={onDeviceNotFound}
          />
        </div>
      )}

      <section className="flex flex-col gap-8 rounded-lg bg-surface p-16">
        <span className="body-1-semi-bold text-base">Callbacks</span>
        <p className="body-2 text-muted" data-testid="connect-new-device-tool-events">
          {events.length > 0 ? events.join(", ") : "None yet"}
        </p>
        {result ? (
          <pre className="body-3 text-base" data-testid="connect-new-device-tool-result">
            {JSON.stringify(result, null, 2)}
          </pre>
        ) : null}
      </section>
    </main>
  );
}
