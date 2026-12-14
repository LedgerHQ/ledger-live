# Auto-upgrade

Build a base version and a minor update, serve them from a local signed feed, then open the base so
it upgrades. From `apps/ledger-live-desktop`:

```bash
node tools/testing/autoupgrade.mts   # restart or quit the app to install, Ctrl+C when done
```

When the app quits, `autoupgrade.mts` waits for Return to open it again with the same feed, for
example to check the installed version. After a restart to install, the updater reopens the app
itself: Return then only focuses it.

| Option                    | Effect                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `--update-from-feed`      | Rebuild the base only, reuse the update from `dist/feed`                                        |
| `--from-feed`             | Rebuild nothing, reuse both builds from `dist/feed`                                             |
| `--bad-signature`         | Sign the update, or the new key with `--rotate-key`, with an untrusted key: it must not install |
| `--rotate-key`            | Sign the update with a new key, signed by the key the app trusts                                |
| `--download-speed <MB/s>` | Serve the feed at this speed to watch the download                                              |

## Examples

```bash
# After changing the updater code: rebuild the base only
node tools/testing/autoupgrade.mts --update-from-feed

# Run again without rebuilding
node tools/testing/autoupgrade.mts --from-feed

# Then check that an update with a bad signature is not installed
node tools/testing/autoupgrade.mts --from-feed --bad-signature

# Check that an update signed by a rotated key installs, then that it does not when an untrusted
# key signed the new key
node tools/testing/autoupgrade.mts --from-feed --rotate-key
node tools/testing/autoupgrade.mts --from-feed --rotate-key --bad-signature

# Watch the update download at 2 MB/s
node tools/testing/autoupgrade.mts --from-feed --download-speed 2
```

## Key rotation

When the update signature does not match the key the app trusts, the app fetches the next key from
`pubkeys/<sha256 of the trusted public key PEM>.pem` in the signature feed, checks that the trusted
key signed it in `.pem.sig`, then checks the update with it: see
[createAppUpdater.ts](../src/main/updater/createAppUpdater.ts). `--rotate-key` publishes that next
key in `dist/feed/pubkeys`.

`tools/testing/build-and-sign.mts --rotate-key` writes the same files, with `EC_PRIV` as the
trusted key, whose public key the build embeds. It does not serve them, and the app it opens does
not read `dist/feed`.

## Before running

- Quit any running Ledger Wallet.
- macOS: the builds are signed with the code signing identity found in your keychain.
- Each run deletes the updater's pending download, in `ledger-live-desktop-updater/pending` under
  the user cache folder, so the app downloads the update again. An installed Ledger Wallet uses the
  same folder.
- Linux: the script runs the AppImage, which needs `libfuse2` like any packaged LWD.
- Windows: installing and updating show a UAC prompt, and replace any installed Ledger Wallet.
- By default the app uses the same data folder as an installed Ledger Wallet; set
  `LEDGER_CONFIG_DIRECTORY` to use another one.
