import {
  LogLevel,
  type LoggerSubscriberService,
  type LogSubscriberOptions,
} from "@ledgerhq/device-management-kit";
import { GLOBAL_FLAGS } from "@bunli/core";
import { inspect } from "node:util";
import { z } from "zod";

const globalFlags = GLOBAL_FLAGS as Record<string, unknown>;

globalFlags["apdu-logs"] = {
  schema: z.boolean().default(false),
  description: "Print APDU exchanges to stderr (may contain sensitive data)",
  argumentKind: "flag",
};

const apduTransportTags = new Set(["[NodeWebUsbApduSender]", "[SpeculosTransport]"]);

let apduLoggingEnabled = false;

export function configureApduLogging(argv: readonly string[]): void {
  apduLoggingEnabled = false;
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--") return;
    if (arg === "--apdu-logs" && (argv[index + 1] === "true" || argv[index + 1] === "false")) {
      apduLoggingEnabled = argv[++index] === "true";
    } else if (arg === "--apdu-logs") {
      apduLoggingEnabled = true;
    } else if (arg === "--apdu-logs=true") {
      apduLoggingEnabled = true;
    } else if (arg === "--apdu-logs=false" || arg === "--no-apdu-logs") {
      apduLoggingEnabled = false;
    }
  }
}

export function isApduLoggingEnabled(): boolean {
  return apduLoggingEnabled;
}

export function getDmkLogLevel(): LogLevel {
  return apduLoggingEnabled ? LogLevel.Debug : LogLevel.Warning;
}

function writeDmkLog(message: string, options: LogSubscriberOptions): void {
  const data = options.data === undefined ? "" : ` ${inspect(options.data)}`;
  process.stderr.write(`DMK${options.tag} ${message}${data}\n`);
}

export class WalletCliDmkLogger implements LoggerSubscriberService {
  log(level: LogLevel | null, message: string, options: LogSubscriberOptions): void {
    if (level !== null && level > LogLevel.Warning) return;
    writeDmkLog(message, options);
  }
}

export class WalletCliApduLogger implements LoggerSubscriberService {
  log(level: LogLevel | null, message: string, options: LogSubscriberOptions): void {
    if (
      !apduLoggingEnabled ||
      level !== LogLevel.Debug ||
      !apduTransportTags.has(options.tag) ||
      !message.includes("[exchange]")
    ) {
      return;
    }
    writeDmkLog(message, options);
  }
}
