# Ledger Key Ring (ring): encrypt files and text with a Ledger

`ring` encrypts files and text with keys rooted in the human's Ledger. `ring init` provisions the ring once per machine through the Ledger Sync app on the device. After that, `encrypt` and `decrypt` run without the device: each `--key` name derives its own AES-256-GCM key (HKDF-SHA256 from the ring root), and every run calls the Ledger Key Ring backend to restore the ring, so the network is required. The ring is recoverable from the seed on any new machine.

Exact flags: `pnpm --silent wallet-cli start ring <init|encrypt|decrypt|keys|destroy|secrets|exec> --help`.

`ring secrets` and `ring exec` are separate from the rest: they read what the human granted to an agent profile, with the agent's own key. They need no `ring init` and no `WALLET_PASS`; see [Agent secrets](#agent-secrets).

## Password: WALLET_PASS from the OS keychain

`ring init`, and `encrypt`, `decrypt` and `destroy` on a password-protected ring, read the password from `WALLET_PASS` whenever it is set, and only otherwise prompt on the terminal. Your shell has no terminal, so you always inject `WALLET_PASS`, and only through command substitution from the human's OS keychain:

```bash
# macOS
WALLET_PASS=$(security find-generic-password -a default -s ledger-wallet-cli -w) pnpm --silent wallet-cli start ring encrypt ...
# Linux (Secret Service)
WALLET_PASS=$(secret-tool lookup service ledger-wallet-cli account default) pnpm --silent wallet-cli start ring encrypt ...
# Windows (PowerShell)
$env:WALLET_PASS=(Get-StoredCredential -Target ledger-wallet-cli).GetNetworkCredential().Password; pnpm --silent wallet-cli start ring encrypt ...
```

- **The human owns the secret.** When the keychain has no entry yet, ask the human to store the password once themselves (`security add-generic-password -a default -s ledger-wallet-cli -w` on macOS, `secret-tool store --label=ledger-wallet-cli service ledger-wallet-cli account default` on Linux; both prompt for the value). A throwaway test password goes into the keychain the same way.
- **Only the substitution appears in your commands.** A literal password in a command, flag or tool call (`WALLET_PASS=hunter2 ...`), test passwords included, leaks into shell history, `ps` output, CI logs and your transcript.
- Even substituted, the value sits in the child process environment, readable with `ps eww` by the same user. That is acceptable; keep it out of logs and `--output json` sinks.

## Init (device, once per machine)

```bash
WALLET_PASS=$(<keychain lookup>) pnpm --silent wallet-cli start ring init --name my-laptop
```

- `--name` is the member name shown in the ring (default: hostname and platform).
- The device opens the Ledger Sync app and the human approves on it. `ring init` sets up the machine that runs it, so on a machine with no USB the ring cannot be initialized here: handing the human the command would set up their computer instead (SKILL.md, "No USB on this machine").
- Done when the command exits 0 and `pnpm --silent wallet-cli start ring keys` runs without `not initialized`.

## Encrypt and decrypt

```bash
# files
WALLET_PASS=$(<keychain lookup>) pnpm --silent wallet-cli start ring encrypt --key my-oss-project -i .publish-tokens -o .publish-tokens.enc
WALLET_PASS=$(<keychain lookup>) pnpm --silent wallet-cli start ring decrypt --key my-oss-project -i .publish-tokens.enc -o .publish-tokens
# text through stdin and stdout (clipboard pattern)
pbpaste | WALLET_PASS=$(<keychain lookup>) pnpm --silent wallet-cli start ring encrypt --key personal-notes | pbcopy
pbpaste | WALLET_PASS=$(<keychain lookup>) pnpm --silent wallet-cli start ring decrypt --key personal-notes | pbcopy
```

- **`--key` names the key.** 1 to 253 characters, no whitespace, free-form: project slugs (`my-oss-project`), environment tags (`openClaw-prod`), notebooks (`personal-notes`). Decrypt needs the exact name used at encrypt. `pnpm --silent wallet-cli start ring keys` lists the names this machine has used (local cache, no network).
- **`-o` is `--out`, a file path.** `--output` is the format (`human` or `json`), and `--output json` requires `--out`.
- Without `-i`, the input comes from stdin, which must be piped.
- **stdout holds the data only without `-o`.** Without `-o`, stdout carries the raw output and nothing else; spinners and status go to stderr. With `-o`, the data goes to the file and stdout carries a one-line confirmation (an NDJSON envelope with `--output json`), never the data.
- Output files are written with mode 0600.

**Decrypted output is a secret.** Route plaintext straight to its destination: a file with `-o` (written 0600) or the clipboard pipe above. To feed another program, decrypt to a file with `-o`, then run that program on the file in its own call inside the sandbox: the bypassed call holds only the `wallet-cli` line (SKILL.md, Host sandbox), and a shell variable does not survive into the next call. Leave it unread: printing it to the terminal or running `cat` on the decrypted file puts the secret into your transcript, logs and scrollback.

## Rotation

The ring's keys derive from an encryption key that rotates whenever a member is removed from the ring. Data encrypted before a rotation can no longer be decrypted: the CLI prints `⚠ Ledger Key Ring rotated since last use` and `decrypt` fails with `wrong key name, corrupted data, or the Ledger Key Ring rotated`. Tell the human; after removing a member they re-encrypt the affected data under the current ring while they still hold the plaintext.

## Destroy

`ring destroy` tears down the ring remotely and wipes this machine's member key. It also makes every secret the human granted to agents unavailable: they have to save them again in the web app. Run it only when the human asks for it. It asks the human to type `destroy` at a prompt, so hand the human the command to run in their own terminal, where they answer both the confirmation and the password prompt.

- A wrong password aborts with no changes. So does a `WALLET_PASS` that is set but empty (a failed keychain lookup): it counts as a mistake, never as a skip, so the remote ring is never orphaned.
- Pressing Enter at the interactive password prompt skips the remote teardown and wipes only the local credentials.
- A failed remote teardown (network, backend) changes nothing locally; re-run when connectivity is back.

## Agent secrets

The human saves logins and API keys in the Agent Intent web app and grants each one to the agents they choose. An enrolled profile (agent-intent.md) lists and uses what it was granted, without the device:

```bash
pnpm --silent wallet-cli start ring secrets --profile <id> --output json
pnpm --silent wallet-cli start ring exec --profile <id> --secret STRIPE_KEY=Stripe -- npm run deploy
```

- `ring secrets` shows each secret's id, name, type and username or key name, never its value, and when an API key expires (`expires_on`) if the human set a date: tell them when it has passed. `missing` means that nothing is stored for the grant, `unreadable` that its data or key is damaged.
- **Use a secret only through `ring exec`**, with the command that needs it: nothing in wallet-cli prints a value or saves it to a file. `ring exec` puts the values in the environment of that one command, so they stay out of your transcript, the command line, shell history and files. `--secret NAME` sets the variable `NAME`; `--secret ENV_VAR=NAME` chooses another one; `--id ENV_VAR=ID` picks a secret by id when several share a name. Repeat both for more secrets. If one secret fails, the command does not start.
- **`ring exec` only prevents accidental leaks.** The command can still read and print the values, and its output is not masked. Never run one that shows its environment (`env`, `printenv`, `set`, a debug mode) or puts the variable on another program's command line.
- `ring exec` runs without a shell: for `$VAR`, a pipe or `&&`, pass a script. The installed `wallet-cli` exits with the command's own code, 127 when the command is not found and 126 when it cannot run; started through a package manager script, every failure becomes 1. A 1 with a wallet-cli error on stderr means that the command did not start. `WALLET_PASS` is not passed on.
- To stop `ring exec`, send SIGTERM to its own process id. A signal to its whole process group reaches the command twice, and the second one can cut its cleanup short.
- `ring exec` says on stderr when an API key has expired and still runs the command: tell the human.
- When `ring exec` has to run outside the host sandbox, so does the command after `--`: say which command it is when you ask.
- A secret that is not listed was not granted to this profile: ask the human to grant it in the web app.

## Errors

| Message | Cause | Action |
|---|---|---|
| `Ledger Key Ring not initialized` | no ring on this machine | `ring init` (device) |
| `Ledger Key Ring already initialized` | ring exists | use it; reset only when the human asks, with `ring destroy` |
| `A member credential already exists in the OS keychain but this session has no Ledger Key Ring metadata` | stray key, e.g. after `session reset` | the human runs `ring destroy` (wipes the stray key locally), then `ring init` |
| `Lost the race` | another process initialized the ring meanwhile | tell the human this device is still registered as a member remotely; they can remove it from another member or from Ledger Live |
| `Password required but no TTY available and WALLET_PASS is not set` | no password source | inject `WALLET_PASS` as above |
| `Password must not be empty.` (`init`, `encrypt`, `decrypt`) / `WALLET_PASS is set but empty` (`destroy`) | keychain lookup returned nothing | check the keychain entry with the human |
| `wrong key name, corrupted data, or the Ledger Key Ring rotated` | different `--key`, damaged file, or rotation | confirm the key name with the human; otherwise see Rotation |
| `--output json requires --out <file>` | JSON format without an output file | add `-o <file>` or drop `--output json` |
| `No input: provide --input FILE or pipe data to stdin` | no `-i` and nothing piped | pass `-i` or pipe the data |
| `Remote teardown failed (network/backend). No local changes made` | destroy could not reach the backend | retry later |
| `Agent secrets are not available yet` | the secret storage backend is not deployed | tell the human; retrying does not help |
| `No granted secret is named` / `has the id` | wrong name, or the secret was not granted to this profile | compare with `ring secrets`, then ask the human to grant it |
| `Several granted secrets match` | several secrets share the name | choose one with `--id` |
| `is missing: it was granted but nothing is stored for it` / `is unreadable` | the secret was not saved completely, or its data is damaged | the human deletes it in the web app and adds it again |
| `no longer has access to the Ledger Key Ring` | the human removed the agent | tell the human; enroll a new profile only when they ask |
| `No confirmation received: stdin ended before "destroy" was typed` | `ring destroy` ran with no terminal to answer the prompt | hand the human the command to run in their own terminal |
