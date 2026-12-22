const SEPARATOR = "--";

export type SplitArgv = {
  /** Arguments before the first `--`, the only ones wallet-cli may interpret. */
  own: string[];
  /** Arguments after the first `--`, or undefined without one. */
  passthrough: string[] | undefined;
};

export function splitArgv(argv: readonly string[]): SplitArgv {
  const separator = argv.indexOf(SEPARATOR);
  if (separator < 0) return { own: [...argv], passthrough: undefined };
  return { own: argv.slice(0, separator), passthrough: argv.slice(separator + 1) };
}

// bunli silently drops unknown --no-foo flags; rewrite to --foo=false for GNU-style negation.
export function normalizeNegatedFlags(argv: readonly string[]): string[] {
  const { own, passthrough } = splitArgv(argv);
  const normalized = own.map(arg => (arg.startsWith("--no-") ? `--${arg.slice(5)}=false` : arg));
  return passthrough ? [...normalized, SEPARATOR, ...passthrough] : normalized;
}

let currentPassthrough: readonly string[] | undefined;

/** bunli gives command handlers no raw argv, so each run records its passthrough arguments here. */
export function setPassthroughArgs(passthrough: readonly string[] | undefined): void {
  currentPassthrough = passthrough;
}

export function getPassthroughArgs(): readonly string[] | undefined {
  return currentPassthrough;
}
