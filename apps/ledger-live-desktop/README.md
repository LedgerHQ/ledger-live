# Ledger Wallet Desktop

Ledger Wallet Desktop (LWD) is the Electron app for Ledger hardware wallets on macOS, Windows, and Linux. Users can manage crypto assets, install apps on Ledger devices, update firmware, verify public addresses, and sign transactions.

- Download: [ledger.com/ledger-live](https://www.ledger.com/ledger-live/)
- System requirements: [Ledger Support](https://support.ledger.com/article/4403310017041-zd)

## Verified

Releases are signed, and the updater verifies signatures before applying a new
version. Hash/signature verification details are available on
[ledger.com/ledger-live/lld-signatures](https://www.ledger.com/ledger-live/lld-signatures).

## Architecture

The app is built with Electron, React, Redux, and RxJS. It uses shared Ledger Wallet logic to communicate with devices, synchronize accounts, and prepare transactions.

Main source areas:

| Path                    | Purpose                                                                 |
| ----------------------- | ----------------------------------------------------------------------- |
| `src/main`              | Electron main process                                                   |
| `src/renderer`          | React UI, screens, modals, bridges, analytics, i18n, and renderer setup |
| `src/renderer/families` | Per coin modules family UI logic                                        |

Product events are documented in [docs/analytics.md](docs/analytics.md). Details of related apps and code sharing are in the root level readme.

## Prerequisite

Run all commands from repository root:

```bash
mise install
pnpm install
```

On Linux, install the Ledger [udev rules](https://github.com/LedgerHQ/udev-rules) so your user can open the device. No system USB library is needed.

## Development

After pulling latest changes:

```bash
pnpm install
pnpm build:lld:deps
```

Run the app:

```bash
pnpm dev:lld        # Run the dev build
pnpm dev:lld:msw    # Run the dev build with Mock Service Workers enabled
```

## Testing

Within LWD, use the following commands for TDD and validatiion checks:

```bash
pnpm nx run ledger-live-desktop:test:jest --with-deps    # unit tests
pnpm desktop lint                                        # lint check
pnpm desktop lint:guardrails                             # security focused lint check
pnpm desktop typecheck                                   # typecheck
```

The coin-family lint baseline and its accepted exceptions are in [docs/lint.md](docs/lint.md). The Zcash native host (Electron main, preload and renderer IPC client) is an accepted exception, listed in [coin-families-exceptions.json](coin-families-exceptions.json).

### E2E Testing

See [`e2e/destkop/README.md`](../../e2e/desktop/README.md) for End-to-End testing details.

## Environment variables

Environment variables are defined in `envDefinitions` within [libs/env/src/env.ts](../../libs/env/src/env.ts).

To force a particular value, passed it in from the CLI when starting the app,

e.g.

```bash
ANALYTICS_CONSOLE=TRUE pnpm dev:lld
```

That flag shows the analytics debug overlay. What the app still owns is in [docs/analytics.md](docs/analytics.md).

## Translations and localisation

Translations are handled internally at Ledger. If a translation string is broken, report it to [Ledger support](https://support.ledger.com/) rather than editing localized content directly.
