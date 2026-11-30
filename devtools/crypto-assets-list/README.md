# @devtools/crypto-assets-list

Browse the tokens the Crypto Assets List (CAL) serves, one section per concern:

- **Options**: the network family, the page size, the maximum of results, a CAL ref and the output fields to request.
- **Tokens**: the tokens read with those options, each expandable to its id, contract address, signature and units, with a button to copy its id. **Load more** reads the next page.

The tool knows no data source: the host owns the query (`query`, `setQuery`, `resetQuery`), reads the list with it and passes the result with `copyToClipboard`. All come from `useCryptoAssetsListToolProps` in `@devtools/bindings`.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)).
