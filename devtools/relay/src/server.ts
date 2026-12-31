import { parseAllowedOrigins } from "./origin.ts";
import { createRelayHub } from "./relay.ts";

const argv = process.argv;
const insecure = argv.includes("--no-sec") || process.env.RELAY_INSECURE === "true";
const verbose = !argv.includes("--quiet");
const logFileIndex = argv.indexOf("--log");
const logFile = logFileIndex !== -1 ? argv[logFileIndex + 1] : undefined;

if (logFileIndex !== -1 && !logFile) {
  console.error("Error: --log option requires a file path argument.");
  process.exit(1);
}

const idleMinutesIndex = argv.indexOf("--idle-minutes");
const idleMinutes = idleMinutesIndex !== -1 ? Number(argv[idleMinutesIndex + 1]) : undefined;

if (idleMinutes !== undefined && !(idleMinutes > 0)) {
  console.error("Error: --idle-minutes option requires a positive number.");
  process.exit(1);
}

const idleTimeoutMs = idleMinutes === undefined ? undefined : idleMinutes * 60_000;

const allowedOrigins = parseAllowedOrigins(argv);
const isInvalidOption = allowedOrigins === undefined;

if (isInvalidOption) {
  console.error("Error: --allow-origin option requires an http(s) URL.");
  process.exit(1);
}

createRelayHub({ secure: !insecure, verbose, logFile, idleTimeoutMs, allowedOrigins });
