# @devtools/wallet-features

Debug controls for the Wallet 4.0 feature flag, one section per concern:

- **Feature flag**: turns the app's `lwdWallet40` or `lwmWallet40` flag on or off.
- **Feature parameters**: one switch per boolean parameter of the flag, locked while the flag is off.
- **Quick actions**: enables or disables the flag and every parameter at once, plus the shortcuts the host declares (`actions`).
- **Feature flag value**: the feature as the app reads it, overrides included.

The tool owns no flag state. The flag, its parameters and the host `actions` come from `useWalletFeaturesToolProps` in `@devtools/bindings`.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)).
