# Debugging the JavaScript bundle

- We use [Rsdoctor](https://rsdoctor.rs) for bundle analysis
- Bundle sizes are checked weekly by [`rsdoctor-weekly.yml`](../../../.github/workflows/rsdoctor-weekly.yml), see [`tools/rsdoctor-report`](../../../tools/rsdoctor-report/README.md)

Run locally:

```bash
pnpm --filter ledger-live-desktop run doctor
```

Reports are written under `rsdoctor/desktop-<bundle>/`. Open the generated HTML for details.
