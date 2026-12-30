---
name: test-packaging-changes
description: PR CI never signs, notarizes or store-packages the Desktop or Mobile apps, so trigger the workflows that do, without publishing anything. Read when a change touches packaging - `electron-builder*.yml`, `apps/ledger-live-desktop/{build*,scripts,tools/dist,fastlane}`, `apps/ledger-live-mobile/{android,ios,fastlane}`, `.env.*` used by builds, or a bump of Electron, electron-builder, React Native or a native dependency - and before saying such a change is tested.
---

# Test packaging changes

A green PR proves little about packaging:

| App | PR CI builds | Never built by PR CI |
|---|---|---|
| Desktop | unsigned Linux AppImage, plus a Linux-only check of `electron-builder{,-nightly,-pre}.yml` | macOS, Windows, MAS, signing, notarization, `pack` / `sign` |
| Mobile | Detox builds (Android `detox`, iOS simulator) | device IPA, signed APK, AAB, provisioning, Fastlane lanes |

## 1. Pick the runs

All run in `LedgerHQ/ledger-live-build`. Dispatch every row that matches.

| Change | Workflow | Proves |
|---|---|---|
| Desktop dependencies, bundling, `files` / `asarUnpack` | `build-desktop.yml` | **unsigned** macOS, Windows and Linux builds |
| Desktop signing, notarization, entitlements, `electron-builder{,-pre,-mas}.yml`, `afterPack`, an Electron or electron-builder bump | `pre-desktop.yml` with `skip-publish=true` | signed and notarized macOS, signed Windows, MAS `.pkg` |
| `apps/ledger-live-desktop/tools/dist` `pack` / `sign`, `apps/ledger-live-desktop/scripts/sign-mac.js`, `electron-builder-nightly.yml`, `build-nightly/` | `nightly-desktop.yml` | the split pack then sign path; needs an Agora approval |
| Android Gradle, manifest, ProGuard, native module | `build-apk.yml` | signed `stagingRelease` APK |
| iOS project, Podfile, entitlements, Fastlane, native module | `build-ios.yml` | signed ad hoc IPA |

A dependency bump that reaches both apps takes the rows for both. If the change also alters runtime behaviour, add E2E with [run-e2e-ci](../run-e2e-ci/SKILL.md): E2E does not exercise a packaged, signed app.

## 2. Dispatch

Push the branch to `LedgerHQ/ledger-live` first. Run `gh` outside the sandbox.

`pre-desktop.yml` and `nightly-desktop.yml` use production signing credentials and can publish. Show the user the full command and wait for approval.

```bash
BR=<feature-branch>   # never develop, main, nightly, release or hotfix
R=LedgerHQ/ledger-live-build

gh workflow run build-desktop.yml -R "$R" -f ref="${BR:?}"
gh workflow run build-apk.yml     -R "$R" -f ref="${BR:?}"
gh workflow run build-ios.yml     -R "$R" -f ref="${BR:?}"

# Signs without publishing. Never drop skip-publish.
gh workflow run pre-desktop.yml -R "$R" -f ref="${BR:?}" -f skip-publish=true

# Publishes nothing only while ref is not "nightly". Never drop ref.
gh workflow run nightly-desktop.yml -R "$R" -f ref="${BR:?}" \
  -f version_override=<package.json version>-nightly.<YYYYMMDD>

gh run list -R "$R" --workflow <file> --limit 3
```

- "Without publishing" covers users and stores: some of these runs still upload sourcemaps to Datadog.
- A shared branch name cancels or queues behind real release runs: `pre-desktop.yml` cancels in progress per ref.
- **Never dispatch** `pre-mobile.yml`, `nightly-mobile.yml` or any `release-*.yml` to test a change. They upload to TestFlight, Firebase, Play or the CDN.
- Composite actions are read `@develop`, so a branch change to one is not tested by these runs: see [ci-workflow-refs](../ci-workflow-refs/SKILL.md).

## 3. Report

Wait for the runs to finish before calling the change tested. Post the run links on the PR as in [run-builds](../run-builds/SKILL.md#4-comment-on-the-pr-if-a-pr-is-in-context), and name what stays untested:

- Android `release` AAB and Play upload.
- iOS App Store export and TestFlight upload.
- Installing and launching the artifact, and desktop auto-update. Ask QA or the user to smoke test the downloaded build.
