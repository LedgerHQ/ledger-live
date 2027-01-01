---
name: devtools-settings
description: Read or change the theme or language of a running Ledger Wallet dev app (desktop or mobile) from the command line. Use when asked to switch the running app to dark or light mode, or to another language. For feature flags, use devtools-feature-flags.
effort: low
---

# Change the theme or language of a running app

Run the [`@devtools/cli`](../../../devtools/cli/README.md) from the repository root.

```sh
devtools/cli/src/main.ts theme [light|dark|system]   # without a value: print it
devtools/cli/src/main.ts language [<code>|system]    # en, fr, pt, …
```

When the user says desktop, add `--app lld`; mobile, `--app lwm`, or `--app ios` / `--app android`. Otherwise leave `--app` out.

Failures such as `NO_APP` or `RELAY_UNREACHABLE`: see [devtools-feature-flags](../devtools-feature-flags/SKILL.md).
