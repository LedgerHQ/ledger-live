# @devtools/account-existence

The `accountExistence` kind of each account (`@domain/entity-account-existence`): one section per account with a Read button, whether it was ever used, the answering source and the last error.

Renders its data with the shared `@devtools/account-bricks`, the only `@devtools/*` package a tool may import ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)). Its props come from `useAccountExistenceToolProps` in `@devtools/bindings`.
