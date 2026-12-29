# wallet-cli (`@ledgerhq/wallet-cli`)

Command-line tool for Ledger Wallet flows over USB, built on the Device Management Kit (DMK) and [Bunli](https://www.npmjs.com/package/bunli). It covers a focused set of flows and does not aim for parity with Ledger Wallet desktop or mobile.

Supported networks: **bitcoin**, **ethereum** and **solana**, including their tokens.

## Usage

```bash
wallet-cli account discover ethereum        # needs a Ledger on USB; saves accounts as ethereum-1, ethereum-2…
wallet-cli balances --account ethereum-1    # session label from discover
wallet-cli send --account ethereum-1 --to 0x… --amount "0.01 ETH" --dry-run
wallet-cli <command> --help                 # exact flags and defaults
```

Most commands accept `--output json`. `send`, `earn deposit`, `earn withdraw`, `agent-intent send` and `agent-intent swap` accept `--dry-run`, which validates without signing or submitting and needs no device. On a first deposit into an Ethereum vault, it validates only the `approve` step: the deposit itself can't be simulated until the allowance is on-chain.

## Commands

| Group | Commands | Device |
| --- | --- | --- |
| Accounts | `account discover`, `session view`, `session reset` | discover only |
| Read | `balances`, `operations`, `assets token`, `assets token-by-id` | no |
| Transfer | `receive`, `send` | yes, except `receive --no-verify` and `send --dry-run` |
| Swap | `swap quote`, `swap status`, `swap execute` | execute only |
| Earn | `earn yields`, `earn positions`, `earn deposit`, `earn withdraw` | deposit / withdraw, except with `--dry-run` |
| Device | `genuine-check` | yes |
| Key Ring | `ring init`, `ring encrypt`, `ring decrypt`, `ring keys`, `ring destroy`, `ring secrets`, `ring exec` | init only |
| Agent Intent | `agent-intent enroll`, `wait`, `recover`, `list`, `show`, `sync`, `send`, `swap`, `intents`, `status`, `cancel` | no |
| Agent skill | `skill list`, `skill retrieve`, `skill install`, `skill doctor` | no |

- **Key Ring** encrypts files or text (AES-256-GCM) under named keys backed by Ledger Key Ring (LKRP). After `ring init`, it needs network access but no device.
- **Agent secrets** are logins and API keys that a user saves in the Agent Intent web app and grants to an agent. `ring secrets --profile <id>` lists them without their values, and `ring exec --profile <id> --secret <NAME> -- <command>` runs a command with secrets in its environment only. They use the agent's own key: no device, no `ring init`. `ring exec` prevents accidental leaks. It does not stop an agent that deliberately runs a command which prints its environment.
- **Agent Intent** gives a remote agent its own software identity. The agent proposes Ethereum and Solana sends and Ethereum swaps, and a human reviews them in the Agent Intent frontend. It needs no device or signer and never broadcasts, and its trust model is separate from `ring`. It stores the agent key in the OS keychain (on Linux, a Secret Service provider such as gnome-keyring); without one, or (on Linux) when it refuses the write or can't read the profile's entry, e.g. a locked collection, `agent-intent enroll` fails with `keychain_unavailable`. On Linux only, `--allow-plaintext-key` stores the key in an unencrypted 0600 file instead, only after the human explicitly agrees, and is ignored when a keychain is available and accepts the key. A profile enrolled that way needs a wallet-cli that has this flag.

The wallet-cli skill documents each command, the safety rules and the Agent Intent flow in detail. Print it with `wallet-cli skill retrieve wallet-cli-usage`, or read the [source on GitHub](https://github.com/LedgerHQ/ledger-live/blob/develop/.agents/skills/ledger-wallet-cli/SKILL.md).

## Agent skill

AI agents should load the wallet-cli skill before running commands. The skill ships inside the binary as `wallet-cli-usage` (the old name `ledger-wallet-cli` still resolves):

```bash
wallet-cli skill install --agent claude   # also cursor, codex, agents; --global or --dir <path>
wallet-cli skill doctor --fix             # reinstall outdated or missing skills
```

- `skill install` replaces a skill that wallet-cli installed earlier, and keeps one edited since then unless you pass `--force`. It deletes the files the earlier skill had and the new one dropped, unless you edited them. It writes a `.wallet-cli-skill.json` sidecar with the version and content hash.
- `skill doctor` reports each install as `up-to-date`, `outdated`, `modified-locally` or `missing`, and exits non-zero on drift. For a `modified-locally` skill it names the files that changed since install, or its skills folder when it has no sidecar. `--fix` leaves local edits alone unless you add `--force`.
- On the first command, wallet-cli prints a one-time hint to stderr that suggests `skill install`. The hint is silent with `--output json`. Set `WALLET_CLI_NO_NUDGE=1` to turn it off.

## Prerequisites

- A Ledger on USB, or [Speculos](#speculos), for the commands marked in the Device column. `genuine-check` needs a physical Ledger
- On Linux, the Ledger [udev rules](https://github.com/LedgerHQ/udev-rules) so your user can open the device. No system USB library is needed

## Environment and storage

- wallet-cli sends anonymous usage analytics to Segment under one ID shared by every installation, with the IP address replaced by `0.0.0.0` ([`src/analytics/segment.ts`](src/analytics/segment.ts)). Set `DO_NOT_TRACK=1` to turn them off.
- `USER_ID` defaults to `wallet-cli`, so the DMK firmware distribution salt stays stable.
- `swap quote`, `swap execute` and `agent-intent swap` authenticate their quote requests to the Ledger API with a dedicated key. The key is stored in the OS keychain as `api-auth-key-<hash>` (service `ledger-wallet-cli`). Without a usable OS keychain (on Linux: no Secret Service), or when the key can't be saved there, quote requests are sent without a token and a warning is printed on stderr; no throwaway key is generated. It is not the Key Ring key, and `session reset` and `ring destroy` do not remove it. If authentication fails or takes more than 10 s (not counting a keychain dialog waiting for the user), the request is sent without a token.
- `LEDGER_AUTH_KEYCLOAK_BASE_URL`, `LEDGER_AUTH_KEYCLOAK_REALM` and `LEDGER_AUTH_CLIENT_ID` override the Keycloak defaults for development.
- `SWAP_API_BASE` points `swap quote`, `swap execute`, `swap status` and `agent-intent swap` at another Swap API for development, and wallet-cli prints that URL on stderr. The default is `https://swap.ledger.com/v5`. It must be an http(s) URL without `user:pass@`, query or fragment, or wallet-cli stops before any request. Quote requests send their token there, so point Keycloak at the same environment. For staging: `SWAP_API_BASE=https://global.api.stg.ledger-test.com/swap/v5` and `LEDGER_AUTH_KEYCLOAK_BASE_URL=https://global.api.stg.ledger-test.com/keycloak`.
- `WALLET_CLI_AGENT_SECRETS_STORAGE=app16-collocated` makes `ring secrets` and `ring exec` read the development copy that the web app keeps in the user's Ledger Sync document, so the profile needs Ledger Sync account access. The default, `app17`, has no backend yet: a granted secret answers `Agent secrets are not available yet.`
- The compiled binary also reads these variables from a `.env` file in the folder it runs in, and `pnpm wallet-cli start` from `apps/wallet-cli/.env`. Other files, such as `.env.local`, are not read. A `$VAR` inside a value is not expanded. A variable already set in the environment wins. `ring exec` does not pass the variables of `.env` to the command it runs.

## Speculos

Device commands talk to the first USB Ledger. Setting `SPECULOS_API_PORT` switches them to a [Speculos](https://github.com/LedgerHQ/speculos) emulator instead, for local development and agents without hardware. wallet-cli reads the same variables as the Ledger Live Desktop e2e setup:

| Variable | Default | Meaning |
| --- | --- | --- |
| `SPECULOS_API_PORT` | none | Speculos REST API port. Required to use Speculos |
| `SPECULOS_ADDRESS` | `http://127.0.0.1` | Speculos host. A port in the address wins over `SPECULOS_API_PORT` |
| `SPECULOS_DEVICE` | `nanoSP` | Emulated model: `nanoS`, `nanoSP`, `nanoX`, `stax`, `flex` (or `europa`) or `nanoGen5`. Other values fall back to `nanoSP`. Match `--model` |

```bash
SPECULOS_API_PORT=5000 SPECULOS_DEVICE=nanoSP wallet-cli account discover --network ethereum --output json
```

- Speculos must already run the app the command needs. wallet-cli does not start it or press its buttons, so stick to flows without on-device approval, such as `account discover`. A prompt to open the app gives up after `--device-timeout` with code 6 (`timeout`). Signing and address verification have no timeout of their own: an unanswered prompt ends only when the HTTP call to Speculos times out, after about 5 minutes, with code 1 and the message `GeneralDmkError`.
- An unreachable Speculos exits with code 3 (`disconnected`), with the underlying error in the message. A connect that gets no answer exits with code 6 (`timeout`) after about 10 to 20 s. `genuine-check` refuses to run, since an emulator has no attestation keys.
- On macOS, the AirPlay Receiver already listens on port 5000 and answers with 403, which wallet-cli reports as an unreachable Speculos. Publish Speculos on another port (`docker run -p 127.0.0.1:45000:5000 …` with `SPECULOS_API_PORT=45000`) or turn off AirPlay Receiver in System Settings.
- `pnpm apdu-proxy` relays a **USB** Ledger to Ledger Live through `DEVICE_PROXY_URL`, even when `SPECULOS_*` is set. It is not the Speculos transport, and Ledger Live can use Speculos directly.

## Development

Running from source needs [Bun](https://bun.sh) ≥ 1.1.0 and the monorepo (see [repo commands](../../docs/repo-commands.md) for setup):

```bash
pnpm wallet-cli start -- <command> [args]   # from the repo root
pnpm start -- <command> [args]              # from apps/wallet-cli
pnpm test                                   # see src/testing/README.md
pnpm build                                  # scripts/build.mjs: dist/<target>/cli
```

- `pnpm build` compiles your own platform only. With `CI=true`, it compiles every release target, which needs every platform's native optional packages, such as `@napi-rs/keyring`. `prepare:npm`, `pack:check` and `smoke:npm` need that full build.
- The embedded skill is generated from [`.agents/skills/`](../../.agents/skills) into `src/skills/manifest.gen.ts`. The file is gitignored and regenerated before `typecheck`, `test` and `build`. `pnpm check:skills` validates it.
- The binary's copy and the copy published to [LedgerHQ/agent-skills](https://github.com/LedgerHQ/agent-skills) go through one transform, [`scripts/standalone-skill-transform.mjs`](./scripts/standalone-skill-transform.mjs). Don't add a second copy of its rules.
- The agent plugin (manifests for Hermes, OpenClaw, Claude Code, Cursor and Codex, its README and a smoke test) lives in [`agent-plugin/`](./agent-plugin). `pnpm export:agent-plugin <dir>` writes it to `<dir>` with the skill and the wallet-cli version; the manual `[Wallet CLI] - Sync Plugin` workflow publishes it to [LedgerHQ/agent-skills](https://github.com/LedgerHQ/agent-skills) after a release.

`@ledgerhq/live-cli` ([`apps/cli`](../cli)) is a separate tool. It is internal and Speculos-only, and is used by e2e suites and CI.

### Adding a command

Top-level commands are listed in [`src/commands/registry.ts`](src/commands/registry.ts) with their name, description, subcommand names and a loader. `src/cli.ts` loads only the modules of the commands named on the command line. Root help, unknown-command suggestions and analytics read the registry. A command module takes its description from the registry with `commandDescription("<name>")`, and `registry.test.ts` fails when a command module is missing from the registry or its subcommands no longer match.
