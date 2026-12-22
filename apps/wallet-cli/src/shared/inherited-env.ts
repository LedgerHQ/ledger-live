const SET_AT_STARTUP = ["USER_ID", "LEDGER_CLIENT_VERSION"];
const inherited = SET_AT_STARTUP.map(name => [name, process.env[name]] as const);

/** `process.env` without the values `live-common-setup` writes for wallet-cli itself. */
export function inheritedEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  for (const [name, value] of inherited) {
    if (value === undefined) delete environment[name];
    else environment[name] = value;
  }
  return environment;
}
