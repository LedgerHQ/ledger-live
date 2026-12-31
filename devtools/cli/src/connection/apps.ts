import { on } from "node:events";
import {
  createRetrieveConnectedDevicesProtocol,
  type Device,
} from "@devtools/protocols/retrieve-connected-devices";
import { createTransport, identityUrl } from "@devtools/transport";
import { CLI_ID } from "../constants.ts";
import { createConnectionEvents } from "./connectionEvents.ts";
import { CliError } from "../errors.ts";

const describeApp = ({ id, name }: Device) => `${id}  ${name}`;

export const formatApps = (apps: readonly Device[]) => apps.map(describeApp).join("\n");

/** Keeps the apps whose session uid, app id, platform or version is `selector`; all of them without one. */
export function matchApps(apps: readonly Device[], selector?: string): Device[] {
  return apps.filter(
    app => !selector || app.id === selector || app.name.split(" ").includes(selector),
  );
}

export type WaitMode = {
  timeoutMs: number;
  /** The relay just became reachable, so apps connect one after the other. */
  appsAreReconnecting: boolean;
};

/**
 * Waits until an app that matches `selector` is connected to the relay. With `appsAreReconnecting`,
 * it waits for the whole timeout to find them all, unless `selector` is a session uid.
 */
export async function waitForApps(
  hubUrl: string,
  selector: string | undefined,
  { timeoutMs, appsAreReconnecting }: WaitMode,
): Promise<Device[]> {
  const { events, onError, onClose } = createConnectionEvents();
  let matches: Device[] = [];
  const timeout = AbortSignal.timeout(timeoutMs);
  const updates = on(events, "apps", { signal: timeout });
  const transport = createTransport(
    {
      url: identityUrl(hubUrl, { role: "tool", id: CLI_ID }),
      origin: CLI_ID,
      reconnection: { enabled: false },
    },
    {
      ...createRetrieveConnectedDevicesProtocol({
        setDevices: apps => events.emit("apps", apps),
      }),
      onError,
      onClose,
    },
  );

  transport.connect();
  try {
    for await (const [apps] of updates) {
      matches = matchApps(apps, selector);
      const isSessionUid = matches.some(app => app.id === selector);
      const mayFindMore = appsAreReconnecting && !isSessionUid;
      if (matches.length > 0 && !mayFindMore) return matches;
    }
  } catch (error) {
    if (!timeout.aborted)
      throw new CliError("RELAY_UNREACHABLE", `Cannot reach the relay at ${hubUrl}.`, {
        cause: error,
      });
  } finally {
    transport.disconnect();
  }
  if (matches.length > 0) return matches;
  throw new CliError(
    "NO_APP",
    `No ${selector ? `"${selector}" ` : ""}app is connected to the relay. Check that a dev build is running.`,
  );
}

export function pickOnlyApp(apps: readonly Device[]): Device {
  const [app, ...others] = apps;
  if (!app || others.length > 0) {
    throw new CliError(
      "SEVERAL_APPS",
      `Several apps match, pick one with --app:\n${formatApps(apps)}`,
    );
  }
  return app;
}
