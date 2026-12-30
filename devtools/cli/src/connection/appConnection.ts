import { once } from "node:events";
import type { CopyStoreMessages } from "@devtools/protocols/copyStore";
import type { Device } from "@devtools/protocols/retrieve-connected-devices";
import { createTransport, identityUrl } from "@devtools/transport";
import { CLI_ID } from "../constants.ts";
import { createConnectionEvents } from "./connectionEvents.ts";
import { CliError } from "../errors.ts";

const ANSWER_TIMEOUT_MS = 10_000;

export type AppConnection = {
  readState(): Promise<unknown>;
  dispatch(action: { type: string; payload: unknown }): void;
  close(): void;
};

/** Opens a connection to one app, through the relay. */
export async function connectToApp(hubUrl: string, app: Device): Promise<AppConnection> {
  const { events, onError, onClose } = createConnectionEvents();
  const transport = createTransport<CopyStoreMessages>(
    {
      url: identityUrl(hubUrl, { role: "tool", id: CLI_ID, target: app.id }),
      origin: CLI_ID,
      historyLimit: 0,
      reconnection: { enabled: false },
    },
    {
      onOpen: () => events.emit("open"),
      onReceive: (kind, payload) => events.emit(kind, payload),
      onError,
      onClose,
    },
  );

  /** Listens for the answer before it sends the request, and fails if either one does. */
  async function request(send: () => void, answer: "open" | "snapshot"): Promise<unknown> {
    try {
      const [[payload]] = await Promise.all([
        once(events, answer, { signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS) }),
        Promise.resolve().then(send),
      ]);
      return payload;
    } catch (error) {
      transport.disconnect();
      throw new CliError("NO_ANSWER", `"${app.name}" did not answer.`, { cause: error });
    }
  }

  await request(() => transport.connect(), "open");

  return {
    readState: () => request(() => transport.send("requestSnapshot", null), "snapshot"),
    dispatch: action => {
      transport.send("action", action);
    },
    close: () => transport.disconnect(),
  };
}
