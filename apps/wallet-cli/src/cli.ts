#!/usr/bin/env bun
import "./shared/dotenv";
import "@shared/env";
import { resolve } from "node:path";
import { createCLI } from "@bunli/core";
import "./live-common-setup";
import { emitTestingBuildBannerIfNeeded } from "./shared/testing-build-banner";
import { maybeShowFirstRunNudge } from "./shared/first-run-nudge";
import { normalizeNegatedFlags, setPassthroughArgs, splitArgv } from "./shared/invocation-argv";
import bunliConfig from "../bunli.config";
import { disposeAnalytics, startAnalytics } from "./analytics/segment";
import { withCommandLifecycleAnalytics } from "./analytics/lifecycle-analytics";
import { invokesSubcommand, loadCommands } from "./commands/registry";
import { disposeWalletCliDmkTransportFully } from "./device/register-dmk-transport";
import { getActiveSpeculosTarget } from "./device/speculos-target";
import { setupWalletCliStore } from "./state-manager/configureStore";

emitTestingBuildBannerIfNeeded();

/**
 * Runs the CLI in-process. Called by the test runner directly (no subprocess).
 *
 * Using noExit:true on bunli's run() means bunli returns a numeric exit code
 * instead of calling process.exit(). Any CliProcessExitError thrown by output.ts
 * is caught here so the caller gets a clean numeric code back.
 */
export async function runMain(argv: string[] = process.argv.slice(2)): Promise<number> {
  setupWalletCliStore();
  const cli = await createCLI(bunliConfig as unknown as Parameters<typeof createCLI>[0]);
  for (const command of await loadCommands(argv)) cli.command(command);
  const { own, passthrough } = splitArgv(argv);
  setPassthroughArgs(passthrough);
  // bunli parses what follows `--` as options of the command, but here it belongs to the child.
  const bunliArgv = invokesSubcommand(argv, "ring", "exec") ? own : argv;
  maybeShowFirstRunNudge(bunliArgv);
  const code = await cli.run(normalizeNegatedFlags(bunliArgv), { noExit: true });
  return code ?? 0;
}

if (import.meta.main) {
  // The dev launcher (`pnpm wallet-cli start`) runs from the package dir, so fall back to INIT_CWD
  // (where pnpm was invoked). cwd === PACKAGE_ROOT only holds from source, never in the shipped
  // binary. Done once here so downstream code just resolves against process.cwd().
  const PACKAGE_ROOT = resolve(import.meta.dir, "..");
  if (process.cwd() === PACKAGE_ROOT && process.env.INIT_CWD) {
    try {
      process.chdir(process.env.INIT_CWD);
    } catch {
      // Stale/removed INIT_CWD: keep the current cwd rather than crash every command at startup.
    }
  }
  const argv = normalizeNegatedFlags(process.argv.slice(2));
  try {
    startAnalytics();
    process.exitCode = await withCommandLifecycleAnalytics(argv, () => runMain(argv));
  } finally {
    await disposeWalletCliDmkTransportFully();
    await disposeAnalytics();
  }
  // The Speculos transport cannot abort its HTTP calls, so one left pending after a timeout would
  // hold the process open until Bun's 5-minute fetch timeout.
  if (getActiveSpeculosTarget()) process.exit();
}
