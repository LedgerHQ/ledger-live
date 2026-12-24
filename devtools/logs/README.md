# @devtools/logs

Reads the logs file a user exported from Ledger Wallet, and follows the logs of a running app.

| Host | Logs of the running app | Import a file |
| --- | --- | --- |
| Ledger Wallet Desktop | its own, in any build | yes |
| Ledger Wallet Mobile | its own, in any build | no |
| web-tools, `/dev-tools` | those of the connected app, over the DevTools wire (dev builds only) | yes |
| web-tools, `/logsviewer` | none | yes |

An imported file replaces the live logs on screen until it is closed. It is read on this device and never sent anywhere.

## Files it reads

A JSON array of logs, an object that holds one, or one JSON log per line, from desktop (`timestamp`, `level`, `pname`) or mobile (`date`). Beyond the raw logs, it shows the accounts, device, APDUs, transactions and errors it finds. Each tab shows only when there is something in it.

## Structure

- `src/model/`: parsing, filters and analysis, without UI.
- `src/hooks/useLiveLogs.ts`: reads the `live` source the host gives, and unsubscribes while paused or while a file is open.
- `src/logs/`: the web and native views.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.agents/skills/devtools-import-boundary/SKILL.md)). The host gives the logs in `live`; web-tools gets them from `buildLogsToolProtocol` of [`@devtools/wire`](../wire/README.md).
