# Ledger

The `ledger` plugin gives Claude Code one skill, `wallet-cli-usage`, for driving Ledger's wallet-cli from a terminal. With a Ledger connected over USB, Claude can discover accounts, check balances and history, send, swap and stake, and run a genuine check. Without the device, it can enroll as an Agent Intent agent, import your Ledger Sync accounts and propose Ethereum and Solana payments and Ethereum swaps. It can also encrypt files and text with the Ledger Key Ring, which you set up once with the device. Claude cannot sign a transaction: you approve or reject each one on your Ledger.

## Examples

- "Show my Ethereum accounts and their balances." Claude runs `account discover ethereum` and `balances` with your Ledger plugged in.
- "Is my Ledger genuine?" Claude runs `genuine-check`, and you approve the check on the device.
- "Enroll this agent with my Ledger." Claude sends you a link and a fingerprint to approve on your Ledger.
- "Propose paying 20 USDC to 0x… from my main account." Claude creates a payment intent and gives you a review link; nothing moves until you approve it on your Ledger.

## Install

On Claude Code 2.1.292 or later:

```bash
claude plugin install ledger --marketplace LedgerHQ/agent-skills
```

Inside a session on Claude Code 2.1.275 or later, run `/plugin install ledger --marketplace LedgerHQ/agent-skills`. The plugin needs the `@ledgerhq/wallet-cli` npm package at the plugin's version or later; when it is missing, the skill asks before installing it. See the [Ledger Wallet CLI documentation](https://developers.ledger.com/docs/ai-tools/ledger-cli) for setup.

## What it runs and sends

The plugin is Markdown and JSON, with no hooks or MCP servers, and collects no data itself. The skill has Claude run `wallet-cli` commands, which:

- **Call Ledger services:** blockchain data, swap and staking providers, Ledger Sync, the Ledger Key Ring, and the Agent Intent service with its encrypted enrollment relay.
- **Send anonymous usage analytics to Segment:** the command and flag names, how long a command took, errors with typed values and addresses removed, the network, assets, provider and amounts of a transaction, the swap or vault ID, and the wallet-cli and OS versions. No wallet addresses, account labels, keys or file contents are sent. Set `DO_NOT_TRACK=1` to turn the analytics off.
- **May need to run outside the command sandbox:** USB and the OS keychain are out of its reach. Claude says why and asks through Claude Code's own permission prompt, so your settings decide.
- **May wait in the background:** enrolling or recovering an agent leaves a listener or background job running until you approve on your Ledger.
- **Keep keys in the OS keychain:** the Agent Intent agent key, the Ledger Key Ring credential and a Ledger API key for swap quotes. On Linux without a keychain, the agent key goes to an unencrypted file that any program running as you can read, only if you agree. Other state stays in `~/.local/state/ledger-wallet-cli` (Windows: `%LOCALAPPDATA%\ledger-wallet-cli\State`).

For Ledger Key Ring commands, Claude passes the password you stored in the OS keychain to wallet-cli through command substitution, so it never appears in the conversation.

## Troubleshooting

- **`Ledger not detected` or a USB timeout:** plug in and unlock the Ledger, quit Ledger Wallet or anything else that holds the device, and on Linux install the [Ledger udev rules](https://github.com/LedgerHQ/udev-rules).
- **`keychain_unavailable` on Linux:** install and unlock a Secret Service provider such as gnome-keyring.
- **Enrollment link expired or the page was closed:** ask Claude to enroll again.

Every error and its fix is in [`references/errors.md`](skills/wallet-cli-usage/references/errors.md). For other help, contact [Ledger Support](https://support.ledger.com).

## License

The plugin, wallet-cli and the Agent Intent SDK are released under the Apache License 2.0 ([LICENSE](LICENSE)). Ledger Wallet is released under the MIT License.

## Legal Notice

Terms of use: the [Ledger Agent Intent Terms of Use](https://shop.ledger.com/pages/ledger-agent-intent-terms-of-use) and the [Ledger Wallet Terms of Use](https://shop.ledger.com/pages/ledger-live-terms-of-use). Privacy: the [Ledger Privacy Policy](https://www.ledger.com/privacy-policy). For more information, refer to this [disclaimer](https://developers.ledger.com/docs/ai-tools/overview#important-legal-notice).
