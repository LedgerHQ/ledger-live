const ALLOWED_ENV_NAMES: ReadonlySet<string> = new Set([
  "PATH",
  "HOME",
  "USER",
  "LOGNAME",
  "SHELL",
  "TMPDIR",
  "TEMP",
  "TMP",
  "LANG",
  "LANGUAGE",
  "TZ",
  "__CF_USER_TEXT_ENCODING",
  "XPC_FLAGS",
  "XPC_SERVICE_NAME",
  "COMMAND_MODE",
  "SSH_AUTH_SOCK",
  "SYSTEMROOT",
  "SYSTEMDRIVE",
  "WINDIR",
  "APPDATA",
  "LOCALAPPDATA",
  "USERPROFILE",
  "HOMEDRIVE",
  "HOMEPATH",
  "USERNAME",
  "USERDOMAIN",
  "USERDOMAIN_ROAMINGPROFILE",
  "COMPUTERNAME",
  "COMSPEC",
  "PATHEXT",
  "PROGRAMDATA",
  "PROGRAMFILES",
  "PROGRAMFILES(X86)",
  "PROGRAMW6432",
  "COMMONPROGRAMFILES",
  "COMMONPROGRAMFILES(X86)",
  "COMMONPROGRAMW6432",
  "ALLUSERSPROFILE",
  "PUBLIC",
  "OS",
  "NUMBER_OF_PROCESSORS",
  "PROCESSOR_ARCHITECTURE",
  "PROCESSOR_ARCHITEW6432",
  "PROCESSOR_IDENTIFIER",
  "PROCESSOR_LEVEL",
  "PROCESSOR_REVISION",
  "SESSIONNAME",
  "LOGONSERVER",
  "DRIVERDATA",
  "ONEDRIVE",
  "ONEDRIVECONSUMER",
  "ONEDRIVECOMMERCIAL",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "ALL_PROXY",
]);

const ALLOWED_ENV_PREFIXES = ["LC_"];

const ALLOWED_MARKERS: ReadonlySet<string> = new Set(["--", "--updated"]);
const MACOS_PROCESS_SERIAL = /^-psn_\d+_\d+$/;
const DEEP_LINK = /^(ledgerlive|ledgerwallet):\/\//;

const isAllowedEnvName = (name: string): boolean => {
  const upper = name.toUpperCase();
  return ALLOWED_ENV_NAMES.has(upper) || ALLOWED_ENV_PREFIXES.some(p => upper.startsWith(p));
};

const isAllowedArg = (arg: string): boolean =>
  ALLOWED_MARKERS.has(arg) || MACOS_PROCESS_SERIAL.test(arg) || DEEP_LINK.test(arg);

export const findForbiddenArgs = (argv: readonly string[]): string[] =>
  argv.filter(arg => !isAllowedArg(arg));

export const findForbiddenEnvNames = (env: NodeJS.ProcessEnv): string[] =>
  Object.keys(env).filter(name => !isAllowedEnvName(name));

type LaunchPolicyDeps = {
  argv: readonly string[];
  env: NodeJS.ProcessEnv;
  exit: (code: number) => void;
  warn: (message: string) => void;
};

export function enforceLaunchPolicy({ argv, env, exit, warn }: LaunchPolicyDeps): void {
  const args = findForbiddenArgs(argv.slice(1));
  if (args.length > 0) {
    warn(`Refusing to start with launch arguments: ${args.map(a => a.split("=")[0]).join(", ")}`);
    exit(1);
    return;
  }
  for (const name of findForbiddenEnvNames(env)) delete env[name];
}
