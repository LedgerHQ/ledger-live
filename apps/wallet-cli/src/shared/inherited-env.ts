const callerValues = new Map(
  ["USER_ID", "LEDGER_CLIENT_VERSION"].map(name => [name, process.env[name]]),
);

/** Reads `.env` for wallet-cli itself; a variable the caller set wins. */
export function loadDotenv(): void {
  const callerNames = new Set(Object.keys(process.env));
  try {
    process.loadEnvFile();
  } catch {
    return;
  }
  for (const name of Object.keys(process.env)) {
    if (!callerNames.has(name)) callerValues.set(name, undefined);
  }
}

/** `process.env` without the values wallet-cli set for itself: from `.env` and `live-common-setup`. */
export function inheritedEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  for (const [name, value] of callerValues) {
    if (value === undefined) delete environment[name];
    else environment[name] = value;
  }
  return environment;
}
