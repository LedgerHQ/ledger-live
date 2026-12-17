---
"@ledgerhq/live-cli": major
"@ledgerhq/live-e2e-shared": minor
---

Remove the `send` and `version` CLI commands and every option the e2e suites never pass (`--device`, `--xpub`, `--id`, `--file`, `--appjsonFile`, `--length`, `--paginateOperations`, `--verify`, `--disable-broadcast`, `--wait-confirmation-timeout`; `--scheme` is kept on `liveData` only), and make `tokenAllowance` require `--ownerAddress`. Unknown options now fail instead of being silently dropped.
