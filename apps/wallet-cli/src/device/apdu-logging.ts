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
  description: "Print DMK APDU debug logs to stderr (may contain sensitive data)",
  argumentKind: "flag",
};

let apduLoggingEnabled = false;

export function configureApduLogging(argv: readonly string[]): void {
  apduLoggingEnabled = argv.some(arg => arg === "--apdu-logs" || arg === "--apdu-logs=true");
}

export function getDmkLogLevel(): LogLevel {
  return apduLoggingEnabled ? LogLevel.Debug : LogLevel.Warning;
}

export class WalletCliDmkLogger implements LoggerSubscriberService {
  constructor(private readonly maxLevel: LogLevel = LogLevel.Warning) {}

  log(level: LogLevel | null, message: string, options: LogSubscriberOptions): void {
    if (level !== LogLevel.Debug || level > this.maxLevel) return;
    const data = options.data === undefined ? "" : ` ${inspect(options.data)}`;
    process.stderr.write(`DMK${options.tag} ${message}${data}\n`);
  }
}
