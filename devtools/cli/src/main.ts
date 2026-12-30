#!/usr/bin/env -S node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON
import { parseArgs } from "node:util";
import { parseCommand, USAGE } from "./commands/parseCommand.ts";
import type { Command } from "./commands/types.ts";
import { connectToApp } from "./connection/appConnection.ts";
import { formatApps, pickOnlyApp } from "./connection/apps.ts";
import { findApps } from "./connection/findApps.ts";
import { HUB_URL } from "./constants.ts";
import { CliError } from "./errors.ts";

async function runOnApp(command: Command, selector: string | undefined): Promise<string> {
  const target = pickOnlyApp(await findApps(selector));
  console.error(`App: ${target.name}`);
  const app = await connectToApp(HUB_URL, target);
  try {
    return await command(app);
  } finally {
    app.close();
  }
}

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        app: { type: "string" },
        overridden: { type: "boolean" },
        all: { type: "boolean" },
        help: { type: "boolean" },
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new CliError("USAGE", `${reason}\n\n${USAGE}`, { cause: error });
  }
}

async function main(): Promise<string> {
  const { positionals, values } = readArguments();
  if (values.help) return USAGE;

  if (positionals.length === 1 && positionals[0] === "apps") {
    return formatApps(await findApps(values.app));
  }

  const command = parseCommand(positionals, values);
  if (!command) throw new CliError("USAGE", USAGE);
  return runOnApp(command, values.app);
}

try {
  console.log(await main());
} catch (error) {
  console.error(error instanceof CliError ? `${error.code}: ${error.message}` : error);
  process.exitCode = 1;
}
