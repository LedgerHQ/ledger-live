import { spawn } from "node:child_process";
import { mkdtempSync, openSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { RELAY_PORT } from "../constants.ts";
import { CliError } from "../errors.ts";

const IDLE_MINUTES = 30;
const START_ATTEMPTS = 50;
const START_POLL_MS = 100;

/** Starts the relay in the background when none is listening, and tells whether it did. It outlives this process, and stops by itself when idle. */
export async function ensureRelay(): Promise<boolean> {
  if (await isRelayListening()) return false;

  const privateFolder = mkdtempSync(join(tmpdir(), "ledger-devtools-relay-"));
  const logFile = join(privateFolder, "relay.log");
  const log = openSync(logFile, "wx", 0o600);
  const server = fileURLToPath(import.meta.resolve("@devtools/relay/src/server.ts"));
  const relay = spawn(
    process.execPath,
    [server, "--quiet", "--idle-minutes", String(IDLE_MINUTES)],
    {
      detached: true,
      stdio: ["ignore", log, log],
    },
  );
  relay.unref();

  for (let attempt = 0; attempt < START_ATTEMPTS; attempt++) {
    if (await isRelayListening()) {
      console.error(`Started the relay (pid ${relay.pid}, log ${logFile}).`);
      return true;
    }
    await sleep(START_POLL_MS);
  }
  throw new CliError("RELAY_UNREACHABLE", `The relay did not start, see ${logFile}`);
}

function isRelayListening(): Promise<boolean> {
  return new Promise(resolve => {
    const socket = connect(RELAY_PORT, "127.0.0.1");
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}
