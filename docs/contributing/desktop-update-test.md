# Desktop update test

Every release produces two desktop prereleases on the `next` channel so QA can test the auto-update by hand.

| Build           | Version example      | Published                                              |
| --------------- | -------------------- | ------------------------------------------------------ |
| First (`.0`)    | `4.33.0-next.0`      | Installers, hash and signature. No update feed         |
| Second (`.1`)   | `4.33.0-next.1`      | Installers, hash, signature and the `next*.yml` feed   |

`release-prerelease.yml` creates both on the first push to `release`, with the [`dispatch-desktop-prerelease`](../../tools/actions/composites/dispatch-desktop-prerelease/action.yml) composite: it dispatches `pre-desktop.yml` in `ledger-live-build` for `.0` with `skip-update-feed`, commits the `.1` version bump, then dispatches `.1`. Both dispatches pin the commit SHA, so each build gets its own version. The bump has no changeset, so the final changelog stays clean and the next real prerelease is `next.2`.

## Test the update

1. Wait for both Slack messages from the `[PreRelease] Desktop` workflow. The `.0` message says "Installers only".
2. Download the `.0` installer from the link in its message and install it.
3. Open the app. It offers `.1`, downloads it and verifies its signature.
4. Restart to install, then check the app is on the `.1` version.

## When it does not work

- No update offered: the `.1` run did not publish `next*.yml`. Re-run it from `ledger-live-build`.
- Only hotfixes and `workflow_dispatch` runs build a single prerelease. The pair is made on pushes to `release` only.
- A build failed: re-run that `pre-desktop.yml` run in `ledger-live-build`. Do not re-run `release-prerelease.yml`: the composite stops with an error once the branch is past the first prerelease, so a pair is never dispatched twice.
