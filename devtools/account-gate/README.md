# @devtools/account-gate

The `accountGate` and `assetGate` kinds of each account (`@domain/entity-account-gate`): its account gate and send gate, and per asset read its gate and receive gate, with the source that answered, the last error, and buttons to read them again.

Imports only `@devtools/account-bricks`, which renders its data ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)). Its props come from `useAccountGateToolProps` in `@devtools/bindings`.
