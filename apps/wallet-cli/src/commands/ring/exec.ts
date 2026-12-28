import { spawn as nodeSpawn } from "node:child_process";
import { constants } from "node:os";
import { isatty } from "node:tty";
import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import { trackRingExecStarted } from "../../analytics/ring-analytics";
import { CliProcessExitError } from "../../cli-process-exit-error";
import { resolveAgentSecret } from "../../key-ring/agent-secrets";
import { createCommandOutput } from "../../output";
import { inheritedEnvironment } from "../../shared/inherited-env";
import { getPassthroughArgs } from "../../shared/invocation-argv";
import { stripControlChars, writeStderr } from "../../shared/ui";
import { agentProfileOption } from "./shared";

const ENV_VAR_RE = /^[A-Za-z_]\w*$/;
const WALLET_PASSWORD_VARIABLE = "WALLET_PASS";
const FORWARDED_SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
const EXIT_NOT_FOUND = 127;
const EXIT_NOT_EXECUTABLE = 126;
const EXIT_SIGNAL_BASE = 128;
const SECRET_REQUIRED_MESSAGE = "Pass at least one --secret <NAME> or --secret <ENV_VAR=NAME>";

type SecretMapping = { variable: string; name: string };
type Child = {
  readonly pid?: number;
  kill(signal: NodeJS.Signals): boolean;
  on(event: "error", listener: (error: Error) => void): unknown;
  on(
    event: "close",
    listener: (code: number | null, signal: NodeJS.Signals | null) => void,
  ): unknown;
};
export type SpawnChild = (
  command: string,
  args: readonly string[],
  options: { env: NodeJS.ProcessEnv; stdio: "inherit" },
) => Child;

type ExecRequest = {
  profile: string;
  secrets: readonly SecretMapping[];
  command: string;
  args: readonly string[];
};

const quoted = (value: string) => `"${stripControlChars(value)}"`;

/** Windows ignores the case of variable names. */
const variableKey = (variable: string, platform: NodeJS.Platform) =>
  platform === "win32" ? variable.toUpperCase() : variable;

function parseSecretSpec(spec: string): SecretMapping {
  const separator = spec.indexOf("=");
  const variable = separator < 0 ? spec : spec.slice(0, separator);
  const name = spec.slice(separator + 1);
  if (!ENV_VAR_RE.test(variable)) {
    throw new Error(
      `${quoted(variable)} is not a valid environment variable name. ` +
        "Use --secret ENV_VAR=NAME to choose the variable for a secret.",
    );
  }
  if (!name) throw new Error(`--secret ${quoted(spec)} names no secret. Use ENV_VAR=NAME.`);
  return { variable, name };
}

export function parseSecretSpecs(
  specs: readonly string[],
  platform: NodeJS.Platform = process.platform,
): SecretMapping[] {
  const seen = new Set<string>();
  return specs.map(spec => {
    const mapping = parseSecretSpec(spec);
    const key = variableKey(mapping.variable, platform);
    if (seen.has(key)) {
      throw new Error(`Several --secret options set the variable ${quoted(mapping.variable)}.`);
    }
    seen.add(key);
    return mapping;
  });
}

export function childEnvironment(
  parent: NodeJS.ProcessEnv,
  secrets: readonly (readonly [variable: string, value: string])[],
  platform: NodeJS.Platform = process.platform,
): NodeJS.ProcessEnv {
  const replaced = new Set(
    [WALLET_PASSWORD_VARIABLE, ...secrets.map(([variable]) => variable)].map(variable =>
      variableKey(variable, platform),
    ),
  );
  const inherited = Object.entries(parent).filter(
    ([variable]) => !replaced.has(variableKey(variable, platform)),
  );
  return Object.fromEntries([...inherited, ...secrets]);
}

const STANDARD_STREAMS = [0, 1, 2];
const isInTerminal = () => STANDARD_STREAMS.some(fd => isatty(fd));

/** Replaces every listener of the forwarded signals; returns the undo. */
function forwardSignals(forward: (signal: NodeJS.Signals) => void): () => void {
  const restores = FORWARDED_SIGNALS.map(signal => {
    const previous = process.rawListeners(signal) as NodeJS.SignalsListener[];
    const onSignal = () => forward(signal);
    // Added before the others go, so the signal never falls back to killing the process.
    process.on(signal, onSignal);
    for (const listener of previous) process.off(signal, listener);
    return () => {
      for (const listener of previous) process.on(signal, listener);
      process.off(signal, onSignal);
    };
  });
  return () => {
    for (const restore of restores) restore();
  };
}

function waitForExitCode(child: Child): Promise<number> {
  return new Promise((resolve, reject) => {
    child.on("error", error => {
      const failedToStart = child.pid === undefined;
      if (failedToStart) reject(error);
    });
    child.on("close", (code, signal) => {
      resolve(signal ? EXIT_SIGNAL_BASE + constants.signals[signal] : (code ?? 1));
    });
  });
}

function reportStartFailure(command: string, error: unknown): number {
  const code = (error as NodeJS.ErrnoException).code ?? "unknown error";
  if (code === "ENOENT") {
    writeStderr(`Command not found: ${stripControlChars(command)}\n`);
    return EXIT_NOT_FOUND;
  }
  // The code only: an argument error of `spawn` quotes the environment.
  writeStderr(`Could not run ${stripControlChars(command)} (${code})\n`);
  return EXIT_NOT_EXECUTABLE;
}

/** Calls `start` before its first await. */
async function runChild(
  command: string,
  start: () => Child,
  onStarted: () => void,
  inTerminal: boolean,
): Promise<number> {
  let child: Child | undefined;
  const restoreListeners = forwardSignals(signal => {
    const sentByTerminalToo = inTerminal && signal === "SIGINT";
    if (!sentByTerminalToo) child?.kill(signal);
  });
  try {
    child = start();
    const exitCode = waitForExitCode(child);
    if (child.pid !== undefined) onStarted();
    return await exitCode;
  } catch (error) {
    return reportStartFailure(command, error);
  } finally {
    // Ctrl-C also signals wallet-cli; the restored device hooks would answer a late one with SIGKILL.
    await new Promise(done => setImmediate(done));
    restoreListeners();
  }
}

/** Returns the exit code: the child's own, or the shell's convention for a signal or failed start. */
export async function execWithSecrets(
  { profile, secrets, command, args }: ExecRequest,
  onStarted: () => void,
  spawn: SpawnChild = nodeSpawn,
  inTerminal = isInTerminal(),
): Promise<number> {
  const resolved: Uint8Array[] = [];
  let exitCode: Promise<number>;
  try {
    const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
    const variables: [string, string][] = [];
    for (const { variable, name } of secrets) {
      const value = await resolveAgentSecret(profile, name);
      resolved.push(value);
      if (value.includes(0)) {
        throw new Error(
          `Secret ${quoted(name)} contains a NUL byte, which an environment variable cannot hold.`,
        );
      }
      variables.push([variable, decoder.decode(value)]);
    }
    const env = childEnvironment(inheritedEnvironment(), variables);
    exitCode = runChild(
      command,
      () => spawn(command, args, { env, stdio: "inherit" }),
      onStarted,
      inTerminal,
    );
  } finally {
    for (const value of resolved) value.fill(0);
  }
  return exitCode;
}

export default defineCommand({
  name: "exec",
  description:
    "Run a command with an agent profile's secrets in its environment only. Prevents accidental leaks; the command itself can still read the secrets.",
  options: {
    profile: agentProfileOption,
    secret: option(
      z
        .array(
          z.string(SECRET_REQUIRED_MESSAGE).min(1, SECRET_REQUIRED_MESSAGE),
          SECRET_REQUIRED_MESSAGE,
        )
        .min(1, SECRET_REQUIRED_MESSAGE),
      {
        description:
          "Secret to pass, as NAME or ENV_VAR=NAME to choose the variable (repeatable); the command follows `--`",
        repeatable: true,
      },
    ),
  },
  handler: async ({ flags, positional }) => {
    const out = createCommandOutput("human", { command: "ring exec", network: "all" });
    await out.run(async () => {
      const [command, ...args] = getPassthroughArgs() ?? [];
      if (!command) {
        throw new Error(
          "No command to run. Put it after `--`: " +
            "wallet-cli ring exec --profile <id> --secret <NAME> -- <command> [args…]",
        );
      }
      if (positional.length > 0) {
        throw new Error(
          `Unexpected argument ${quoted(positional[0])} before \`--\`. The command goes after it.`,
        );
      }
      const secrets = parseSecretSpecs(flags.secret);
      const exitCode = await execWithSecrets(
        { profile: flags.profile, secrets, command, args },
        () => trackRingExecStarted({ secretsCount: secrets.length }),
      );
      if (exitCode !== 0) throw new CliProcessExitError(exitCode);
    });
  },
});
