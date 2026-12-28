<!-- Install guide kept in the monorepo: apps/wallet-cli/scripts/export-agent-plugin.mjs does not export it, since LedgerHQ/agent-skills owns its README. Mirror changes into that README by hand, without this comment and without the "Hermes catalog" section, which is for maintainers only. Links are relative to the agent-skills root. -->

# Ledger Agent Skills

A plugin that gives AI agents one skill, `wallet-cli-usage`, for driving the Ledger wallet-cli from a terminal. With it an agent can discover accounts, check balances and history, send, swap and stake from a Ledger connected over USB, and encrypt files with the Ledger Key Ring. It can also enroll itself for Agent Intents, import your Ledger Sync accounts, propose Ethereum and Solana payments and Ethereum swaps that you approve or reject on your Ledger, check their status and cancel a proposal, from a machine that has no Ledger attached. The skill lives in [`skills/wallet-cli-usage/SKILL.md`](skills/wallet-cli-usage/SKILL.md).

The agent never signs anything itself: every transaction is approved or rejected by you on your Ledger device. The skill needs an agent that can run shell commands, such as Claude Code or Codex, on a computer where the wallet-cli npm package can be installed. Full documentation: [Ledger Wallet CLI](https://developers.ledger.com/docs/ai-tools/ledger-cli) on the Ledger Developer Portal.

## Examples

- "Show my Ethereum accounts and their balances." The agent runs `account discover ethereum` and `balances` with your Ledger plugged in.
- "Is my Ledger genuine?" The agent runs `genuine-check`, and you approve the check on the device.
- "Enroll this agent with my Ledger." The agent sends you a link and a fingerprint to approve on your Ledger (see [Agent Intent setup](#agent-intent-setup)).
- "Propose paying 20 USDC to 0x… from my main account." The agent creates a payment intent and gives you a review link; nothing moves until you approve it on your Ledger.
- "Is my payment approved?" The agent checks the intent's status.

## Install

Every platform installs from this git repository. The plugin is called `ledger` and its skill `wallet-cli-usage`.

Install the skill one way only: this plugin, or `wallet-cli skill install`, which copies the skill embedded in your wallet-cli into the agent's skills folder. With both, the agent loads two `wallet-cli-usage` copies that can be at different versions, and `wallet-cli skill doctor` updates only the copy `skill install` wrote. If you switch to the plugin, delete that copy (e.g. `.claude/skills/wallet-cli-usage`).

### Claude Code

This repository is a Claude Code plugin marketplace named `ledger`. On Claude Code 2.1.275 or later, one command adds it and installs the plugin:

```bash
claude plugin install ledger --marketplace LedgerHQ/agent-skills
```

Inside a session, run `/plugin install ledger --marketplace LedgerHQ/agent-skills` instead. On older versions, add the marketplace first:

```bash
claude plugin marketplace add LedgerHQ/agent-skills
claude plugin install ledger@ledger
```

To update, run `claude plugin marketplace update ledger`, then `claude plugin update ledger@ledger`. To remove the plugin, run `claude plugin uninstall ledger@ledger`.

### Codex

This repository is also a Codex plugin marketplace named `ledger`:

```bash
codex plugin marketplace add LedgerHQ/agent-skills
codex plugin add ledger@ledger
```

To update, run `codex plugin marketplace upgrade ledger`. To remove the plugin, run `codex plugin remove ledger@ledger`.

### OpenClaw

```bash
openclaw plugins install git:github.com/LedgerHQ/agent-skills
openclaw skills list
```

`wallet-cli-usage` should appear in the skill list.

### Hermes

```bash
hermes plugins install LedgerHQ/agent-skills --enable
hermes plugins list
```

Hermes exposes the skill as `ledger:wallet-cli-usage`.

### Cursor

```bash
git clone https://github.com/LedgerHQ/agent-skills ~/.cursor/plugins/local/agent-skills
```

Cursor needs a real directory at that path, so clone into it rather than symlinking a checkout. Then run Developer: Reload Window from the command palette and look for the plugin under Customize.

### Grok Bot

Grok Bot reads the same files as Cursor. How to load them into Grok Bot is not documented here yet.

### Other agents

```bash
npx skills add LedgerHQ/agent-skills -s wallet-cli-usage
```

You can also copy the [`skills/wallet-cli-usage`](skills/wallet-cli-usage) directory into your agent's skills directory by hand.

## Requirements

You need the Ledger wallet-cli at the version of this plugin or later (`version` in `plugin.json`), since the plugin is exported from wallet-cli with its version. With a newer wallet-cli, the agent checks each command against its `--help`. When wallet-cli is missing, the agent asks you before it installs the plugin's version globally:

```bash
npm i -g @ledgerhq/wallet-cli@<version from plugin.json>
wallet-cli --version
```

Device commands (`account discover`, `receive`, `send`, `swap execute`, `genuine-check`, `earn deposit` and `earn withdraw`, `ring init`) need an unlocked Ledger connected over USB to the machine that runs them. The Ledger Key Ring and Agent Intents also store keys in the OS keychain: macOS Keychain, Windows Credential Manager, or a Secret Service provider such as gnome-keyring on Linux. Agent Intents can use an unencrypted key file instead, only when you agree (see below). Swap quotes (`swap quote`, `swap execute`, `agent-intent swap`) use a Ledger API auth key that wallet-cli creates on first use and keeps in the same keychain; without a usable keychain they run unauthenticated, and on macOS the keychain may ask for access.

USB and the OS keychain are out of reach of a host's command sandbox, so the agent asks to run those commands outside it through the host's own permission mechanism. It tells you why in one line before each such command, and your host's permission settings decide whether it may. If they refuse, the agent gives you a device command to run yourself; Agent Intent, Ledger Key Ring and session commands use this machine's keychain and state, so the agent tells you they cannot run here instead.

An agent on a remote box or in a container (Grok Bot, a VPS, CI) has no USB access. It can still use Agent Intents, including importing your Ledger Sync accounts with `agent-intent sync` when you shared them, which needs no device. It cannot set up the Ledger Key Ring: `ring init` stores a credential in the keychain of the machine that runs it, so handing it to you would set up your computer instead. For the same reason it asks for addresses or syncs your shared accounts instead of running `account discover`. For any other device command, the agent gives you the exact `wallet-cli` command to run on your own computer with the Ledger plugged in and asks you to report the result.

## Agent Intent setup

The skill treats the agent as a remote agent: it runs on a machine without a Ledger, holds its own software key, and proposes payments and swaps that only you can approve. It enrolls against the production Agent Intent service, unless you give it another Agent Intent app to use, and declares the runtime it runs in with `--source` (`openclaw`, `hermes`, `claude-code`, `codex`, `cursor`, `muse`, `grok-bot` or `other`).

Your part takes two steps:

1. When the agent enrolls, it sends you a link and a fingerprint. Before you open it, update your Ledger's firmware if Ledger Wallet offers it, make sure Ledger Sync is on, and quit the Ledger Wallet desktop app so the browser can reach the device. Open the link, check that the page shows the same fingerprint, and approve on your Ledger: the agent identity, then sharing your Ledger Sync accounts with it, which lets the agent import them. When the page lets you skip sharing, the agent can still propose payments and swaps. Keep the page open until the approvals finish; if you leave it, open the same link again before it expires, and if the page says the agent isn't reachable, wait 10 seconds and reload. You send nothing back: the approval reaches the agent's waiting enrollment over an encrypted relay. The link expires after 30 minutes by default. If the page reports that Ledger Sync account access was not shared, fix the cause (outdated firmware is a known one) and press "Try again" before the link expires.
2. For each payment or swap the agent proposes, open the review link it gives you and approve or reject the intent on your Ledger. Ask the agent at any time for an intent's status, for the list of what it proposed, or to cancel a proposal you have not signed yet.

When you shared your Ledger Sync accounts during enrollment, the agent can also import them (`agent-intent sync`), so it can refer to them by label. It reads public account data only and never uploads anything. When you ask for a payment or swap without saying where from, the agent lists your accounts on the matching network (Ethereum or Solana) and lets you pick one.

Every intent an agent creates is real. Reject the ones you do not want; the agent gives you the intent ID with each review link.

The enroll command prints the link at once but waits until you approve. The agent runs `enroll --detach`, which hands that wait to a background listener; on a host that kills background processes when a command returns, it runs `enroll` as a background job of its terminal tool instead. Either way it checks on the enrollment with `agent-intent wait`. `recover` runs as a background job too, whose output the agent reads. On a terminal tool without background jobs, the agent cannot complete a recovery, nor an enrollment on a host that kills background processes, though it can still run every other Agent Intent command. If the listener or command stops before you approve, that enrollment is lost and the agent starts a new one under a new profile ID.

On Linux without a Secret Service provider (common on headless boxes and in containers), enrollment fails with `keychain_unavailable` and saves nothing. The agent then asks whether it may store its key in plaintext; only if you say yes in that conversation does it re-run enrollment with `--allow-plaintext-key`. The key then goes unencrypted to `~/.local/state/ledger-wallet-cli/agent-intent-keys/<profile>.key` (mode 0600), where any process running as the same user can read it. The keychain entry and the key file are tied to the wallet-cli state directory (by default `~/.local/state/ledger-wallet-cli`, on Windows `%LOCALAPPDATA%\ledger-wallet-cli\State`) and the OS user, so keep both the same between runs or the agent loses its key.

Grok Bot accepts a real `agent-intent send` only in a 1:1 DM with the bot, not in shared rooms.

## Privacy and data

The plugin itself sends nothing. wallet-cli, which the skill runs, talks to:

- Ledger services: blockchain data, swap and staking providers, Ledger Sync, and the Agent Intent service with its encrypted enrollment relay.
- Segment, for anonymous usage analytics: the command and flag names, how long a command took, error names and error messages with typed values and addresses removed, the network, asset class and amount of a send, stake or withdrawal, the Ethereum vault ID of a deposit or withdrawal that went through, as listed by Ledger's vault service, the assets, provider, amounts and swap ID of a swap, the wallet-cli version, and the OS type and version. Every installation reports under the same fixed ID and the IP address is replaced with `0.0.0.0`. No wallet addresses, account labels, keys or file contents are sent. Set `DO_NOT_TRACK=1` in the environment wallet-cli runs in to turn the analytics off.

wallet-cli keeps its state on your machine in `~/.local/state/ledger-wallet-cli` (Windows: `%LOCALAPPDATA%\ledger-wallet-cli\State`) and its keys in the OS keychain. See the [Ledger Privacy Policy](https://www.ledger.com/privacy-policy).

## Disclosure

The plugin is Markdown instructions and JSON manifests, plus an empty OpenClaw entry module (`openclaw.extension.mjs`, which OpenClaw needs for git installs and which registers nothing). It has no hooks or MCP servers and collects no data. The skill has the agent:

- run `wallet-cli` shell commands, and, when it is missing and you agree, install `@ledgerhq/wallet-cli` globally at the plugin's version with a package manager;
- ask, through the host's permission mechanism, to run commands that need USB or the OS keychain outside the host's command sandbox, after saying why in one line;
- reach Ledger services through wallet-cli, which also sends the usage analytics described in [Privacy and data](#privacy-and-data);
- leave a background listener (`wallet-cli agent-intent enroll --detach`) or a background job (`recover`, and `enroll` on a host that kills background processes) waiting until you approve on your Ledger;
- read the Ledger Key Ring password from your OS keychain entry `ledger-wallet-cli` through command substitution, so the password never appears in the conversation;
- store credentials through wallet-cli: the Agent Intent agent key, the Ledger Key Ring credential and the Ledger API auth key for swap quotes go to the OS keychain (the agent key goes to an unencrypted 0600 file instead only when you agree).

## Troubleshooting

- **`Ledger not detected` or a USB timeout:** plug in and unlock the Ledger, quit Ledger Wallet or anything else that holds the device, and on Linux install the [Ledger udev rules](https://github.com/LedgerHQ/udev-rules). If the command ran inside the host sandbox, the agent asks to run it outside the sandbox once. It never re-runs a send, stake, withdrawal or swap that failed after you approved on the device: the transaction may have been broadcast, so the agent checks your recent operations first and re-runs only when you say so.
- **`keychain_unavailable` on Linux:** install and unlock a Secret Service provider such as gnome-keyring, or let the agent store its Agent Intent key in a plaintext file (see [Agent Intent setup](#agent-intent-setup)).
- **Enrollment link expired or the page was closed:** ask the agent to enroll again; it starts a new enrollment.

The skill lists every error wallet-cli prints with its fix in [`references/errors.md`](skills/wallet-cli-usage/references/errors.md).

## Support and security

For help with your Ledger or Ledger Wallet, contact [Ledger Support](https://support.ledger.com). Report security vulnerabilities through the [Ledger Donjon bug bounty](https://donjon.ledger.com/bounty/).

## License

The plugin, wallet-cli and the Agent Intent SDK it uses are released under the Apache License 2.0 (`license` in `plugin.json`). Ledger Wallet is released under the MIT License.

## Other skills in this repository

[`skills/dmk`](skills/dmk) holds skills for integrating the Ledger Device Management Kit (DMK), the TypeScript SDK for communicating with Ledger devices. They are not part of the `ledger` plugin:

```bash
npx skills add LedgerHQ/agent-skills -s ledger-dmk-implementation dmk-intent-vocabulary dmk-business-logic
```

## Hermes catalog

Hermes loads the plugin from the root `plugin.json` (Agent Plugins v1). Do not add a `plugin.yaml`: Hermes would treat the plugin as a native one, which takes precedence, and the skill would no longer load.

To list a release, open a PR to [`NousResearch/hermes-agent`](https://github.com/NousResearch/hermes-agent) that adds `plugin-catalog/ledger.yaml` with the content below, following the [catalog submission guide](https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/catalog-submission). Set `sha` to the full SHA of the release commit on `main` and `version` to the version in `plugin.json`, then check that commit with `hermes plugins validate <checkout> --install-deps`. Copy the [Disclosure](#disclosure) list into the PR description.

```yaml
name: ledger
title: Ledger
repo: https://github.com/LedgerHQ/agent-skills
sha: <full SHA of the release commit>
description: "Ledger wallet-cli skill: send, swap and stake from a Ledger hardware wallet, and propose Ethereum and Solana payments and Ethereum swaps through Agent Intents that a human approves on their Ledger. Disclosure — Markdown skill and JSON manifests, plus an empty OpenClaw entry module that registers nothing (no hooks or MCP servers; the plugin collects no data); it has the agent run wallet-cli shell commands (and, with the human's consent, install @ledgerhq/wallet-cli at the plugin's version when missing), which call Ledger services and send anonymous usage analytics to Segment (DO_NOT_TRACK=1 turns them off); USB and keychain commands ask the host's permission to run outside its sandbox; enroll/recover wait in the background until the human approves; wallet-cli stores the agent key in the OS keychain (or, only with the human's consent, an unencrypted 0600 file), a Ledger API auth key for swap quotes in the OS keychain, and state in ~/.local/state/ledger-wallet-cli (Windows: %LOCALAPPDATA%\\ledger-wallet-cli\\State)."
maintainer: LedgerHQ
tier: community
category: tools
docs_url: https://github.com/LedgerHQ/agent-skills#readme
requires_hermes: ">=0.21.5"
version: "<version from plugin.json>"
capabilities:
  provides_tools: []
  provides_hooks: []
  provides_middleware: []
  requires_env: []
```

## Legal Notice

Terms of use: the [Ledger Agent Intent Terms of Use](https://shop.ledger.com/pages/ledger-agent-intent-terms-of-use) and the [Ledger Wallet Terms of Use](https://shop.ledger.com/pages/ledger-live-terms-of-use). For more information, refer to this [disclaimer](https://developers.ledger.com/docs/ai-tools/overview#important-legal-notice).

These AI skills are provided by Ledger SAS as a developer resource to accelerate integration with Ledger products. They are provided "as is," without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement.

Skills encode patterns derived from official Ledger documentation and publicly available source code. They do not constitute a security audit, certification, or endorsement of any code, smart contract, or application built using them.

Ledger SAS does not guarantee that outputs from these skills are secure, correct or free from vulnerabilities. Due to the non-deterministic nature of artificial intelligence models, you acknowledge that outputs generated by these skills may contain errors, inaccuracies, or outdated information. The developer is solely responsible for the security, correctness, and compliance of their code, smart contracts and applications.

Use of these skills does not establish any contractual, advisory, partnership, or fiduciary relationship between the developer and Ledger SAS or its affiliates.
To the maximum extent permitted by law, Ledger SAS and its affiliates shall not be liable for any direct, indirect, incidental, special, punitive, or consequential damages arising from the use of, or reliance on, these skills. This includes, but is not limited to, the loss of digital assets, unauthorized access, smart contract exploits, or application malfunction.
