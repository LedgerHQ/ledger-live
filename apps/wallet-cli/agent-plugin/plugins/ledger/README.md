# Ledger

The `ledger` plugin gives Claude Code one skill, `wallet-cli-usage`, for driving Ledger's wallet-cli from a terminal. With a Ledger connected over USB, Claude can discover accounts, check balances and history, send, swap and stake, and run a genuine check. Without the device, it can enroll as an Agent Intent agent, import your Ledger Sync accounts and propose Ethereum and Solana payments and Ethereum swaps. Claude never signs anything: you approve or reject every transaction on your Ledger.

## Install

```bash
claude plugin install ledger --marketplace LedgerHQ/agent-skills
```

Inside a session, run `/plugin install ledger --marketplace LedgerHQ/agent-skills`. The plugin needs the `@ledgerhq/wallet-cli` npm package at the plugin's version or later; when it is missing, the skill asks before installing it.

Setup, privacy and data, and troubleshooting are in the [repository README](https://github.com/LedgerHQ/agent-skills#readme) and the [Ledger Wallet CLI documentation](https://developers.ledger.com/docs/ai-tools/ledger-cli).

## License

The plugin, wallet-cli and the Agent Intent SDK are released under the Apache License 2.0 ([LICENSE](LICENSE)). Ledger Wallet is released under the MIT License.

## Legal Notice

Terms of use: the [Ledger Agent Intent Terms of Use](https://shop.ledger.com/pages/ledger-agent-intent-terms-of-use) and the [Ledger Wallet Terms of Use](https://shop.ledger.com/pages/ledger-live-terms-of-use). Privacy: the [Ledger Privacy Policy](https://www.ledger.com/privacy-policy). For more information, refer to this [disclaimer](https://developers.ledger.com/docs/ai-tools/overview#important-legal-notice).
