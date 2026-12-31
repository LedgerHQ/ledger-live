# Rsdoctor bundle report

Compares the bundle sizes of two commits from their Rsdoctor reports, for
[`rsdoctor-weekly.yml`](../../.github/workflows/rsdoctor-weekly.yml).

The workflow runs every Monday at 02:30 UTC against develop 7 days earlier and posts to
Slack #live-repo-health. It shares the node of the Monday SonarQube scan, so it adds no runner node.

## Compare any two commits

```sh
gh workflow run rsdoctor-weekly.yml -f ref=develop -f days=30
gh workflow run rsdoctor-weekly.yml -f ref=my-branch -f baseline_ref=develop
```

With `baseline_ref`, `days` sets how much growth is allowed, 7 by default. Add `-f slack=true` to
post the result. The run summary always shows the full table.

## Growth limit

Each bundle's total, gzip and initial JavaScript sizes are rated against the baseline:

| Status | Change |
| --- | --- |
| 🟢 flat or smaller | under 0.1 % or 10 KB, or a drop |
| 🟡 grew | up to 1 % or 50 KB a week, whichever is larger, scaled to the compared days |
| 🔴 over the limit | more than that |

The numbers are `LIMITS` in [`src/compare.ts`](src/compare.ts). They come from develop between
24 Nov and 18 Dec 2026, where a week grew by 0.1 to 0.9 % and only step changes went past 1 %.

## Run locally

```sh
pnpm --filter ledger-live-desktop run doctor
pnpm --filter live-mobile run doctor
CURRENT_DIR=rsdoctor BASELINE_DIR=<older reports> DAYS=7 \
  REPO_URL=https://github.com/LedgerHQ/ledger-live RUN_URL=local \
  CURRENT_REF=local CURRENT_SHA=local BASELINE_REF=local BASELINE_SHA=local \
  node tools/rsdoctor-report/src/report.ts
```
