---
name: devtools-feature-flags
description: Read, enable, disable, set or reset the feature flags of a running Ledger Wallet dev app (desktop or mobile) from the command line. Use when asked to turn a feature flag on or off, change its params, or check its current value in the app that is running.
effort: low
---

# Control the feature flags of a running app

Run the [`@devtools/cli`](../../../devtools/cli/README.md) from the repository root. It works on dev builds only, and starts the relay and the Android port forwarding itself.

```sh
devtools/cli/src/main.ts flags enable <flag>...    # or disable: keeps the params
devtools/cli/src/main.ts flags get <flag>...
devtools/cli/src/main.ts flags set <flag> '<json>'
devtools/cli/src/main.ts flags reset <flag>...     # or --all
devtools/cli/src/main.ts flags list                # every flag, on or off
```

When the user says desktop, add `--app lld`; mobile, `--app lwm`, or `--app ios` / `--app android`. Otherwise leave `--app` out.

## Try first, look up only on failure

1. **Run the command at once**, with the id the user gave. If they only described the flag, join their words in camelCase (`newDeviceList`). Do not run `apps`, `flags list` or `flags get` before.
2. **It fails with `UNKNOWN_FLAG`:** the message names the closest ids.
   - One clearly fits, such as a typo: run the command with it, and tell the user which id you used.
   - Several could fit: ask the user which one, as a short lettered list (A, B, C) with the best match first.
   - None fits: run `flags list` and read the whole list, unfiltered. If nothing fits there either, say so.
3. **Report** the app and the resolved value the command printed. An override persists until `flags reset`.

For several flags, pass every id to one command: an unknown id changes nothing. Run one command at a time and stop at the first failure. Only the command that starts the relay or forwards the Android port may wait, 8 seconds at most.

To change a param, run `flags get`, then `flags set` with the whole object: it does not merge. Run `flags reset --all` only when the user asks for it: it also clears overrides they set by hand.

## Other failures

| Code | What to do |
| --- | --- |
| `NO_APP` | Do not retry. Ask the user to check that a dev build is running. An iPhone needs [the relay's QR code](../../../devtools/relay/README.md#mobile-discovery). |
| `SEVERAL_APPS` | Pick with `--app` from the printed list, or ask. |
| `STILL_NOT_APPLIED` | The override is saved, but `desktop_version` or `mobile_version` excludes the app version. Run `flags set` with the value, without that field. |
| `RELAY_UNREACHABLE` | A sandboxed shell may block local connections. Run the command outside the sandbox. |

If the command succeeds but the screen did not change, suggest a reload: some flags are read once at startup.
