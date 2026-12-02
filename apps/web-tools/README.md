# Web Tools

**Production hosted at https://live.ledger.tools/**

The `web-tools` project is a web application that provides a set of tools to interact with Ledger Live ecosystem and test the ability of the stack to go web. It aim to be a developer web playground for any tools we need. By having this project running, we also ensure all our libraries are buildable for the web at any point in time.

Today we have:

- **Logs Viewer**: a tool to view logs exported from a Ledger Live application. This is useful for the customer support to investigate issues in collaboration with developers. Its APDUs tab translates each device exchange into a sentence and can explain selected exchanges with Claude, see [Logs Viewer APDUs](#logs-viewer-apdus).
- **Ledger Live Desktop signatures**: this allows a user to verify if a Ledger Live Desktop build is legit but cross verifying the signature of the build with the public key of the Ledger Live Desktop team.
- **REPL**: this allows developers to test the connectivity on the web through various web implementation of HW Transports against our different hardware wallets. (U2F, WebHID, WebUSB, Web Bluetooth,...). This is a low level technical tool for developers where you can execute arbitrary APDUs.
- **Synchronisation**: this allows developers to test the coin implementations on the web. The page allows to take a Account ID and do a full synchronisation with the implementations. This helps revealing web specific issues like CORS or libraries that wouldn't be web compatible.
- **Network Troubleshooting**: allows to run basic HTTP check on some important API endpoints Ledger Live uses. This typically allows us to ask if a user can access our network from there location (e.g. through VPN / behind firewall / etc...)
- **Domain TLV Parser**: allows to parse a domain APDU (TLV) returned by the Ledger NFT Metadata service. This is useful to test the parsing done in the Ethereum app.
- **SVG Icons**: helper to facilitate the creation of currency SVG icons for the Ledger Live application. This will validate icons correctly matches Ledger Live expectations and will prefill a PR creation.
- **Derivation Paths**: Get a simple list of supported derivation paths for a given currency
- **Firmware App Deployments**: a matrix of which device app version is published on each device, provider (P1 production, P4 pre-production) and OS track (current stable, and the next prerelease when one exists). Reads the Manager API directly from the browser, so it answers "is this app rebuilt for the upcoming OS yet?" without a device.

## Logs Viewer APDUs

The APDUs tab of `/logsviewer` shows each device exchange as a sentence, such as `Ethereum · signTransaction (3 chunks) → Rejected on device (6985)`. Consecutive calls of one command count as chunks only when their P1/P2 differ, which is how chunked commands mark their parts. Otherwise they read `Ethereum · getAddress ×3 (different requests) → OK`. The **Raw** mode keeps the original hex lines.

### Where the names come from

Command names, apps and status words come from `src/pages/logsviewer-apdus/apduRegistry.gen.ts`, which is generated and gitignored. The generator in `scripts/apdu-registry/` reads:

- the `Command` classes of the installed Device Management Kit, signer kits, contacts kit and `@ledgerhq/dmk-ledger-wallet`, from the source maps they ship. Any other published `@ledgerhq` package that depends on the Device Management Kit and ships command classes in its source maps is read too, whatever its name;
- the `transport.send` and `sendApdu` calls of the checked-out `libs/ledgerjs/packages/hw-*` packages, of the installed npm `@ledgerhq/hw-*` packages that are not checked out (such as `@ledgerhq/hw-ledger-key-ring-protocol`, the Ledger Sync app), and of OS sources (`libs/ledger-live-common/src/hw`, `libs/ledger-live-common/src/deviceSDK/commands`, `libs/device-core/src`). Installed packages that send nothing and are not mapped, such as transports, are skipped.

A new APDU needs no change here: it shows up after the dependency bump or in the checkout. A new `hw-*` package, checked out or installed, is still extracted, and the page warns with the line to add to `HW_APP_DEVICE_APPS` in `scripts/apdu-registry/legacyApps.mts`.

The `predev`, `prebuild`, `pretest`, `precoverage` and `pretypecheck` hooks regenerate the registry. To run it alone:

```bash
pnpm --filter @ledgerhq/web-tools generate:apdu-registry [--check] [--verbose]
```

- `--check` runs every guardrail without writing the file. `--verbose` also lists the diagnostics.
- Running a single jest file directly (`pnpm exec jest <file>`, or from an editor) skips the hooks: generate the registry once first.
- The generator fails on structural breakage, such as a DMK log format change or a kit without source maps. `APDU_REGISTRY_ALLOW_ERRORS=1` turns those errors into warnings on a local run; it is ignored when `CI` or `VERCEL` is set.

### Explain this exchange

An opt-in way to ask Claude about selected rows. **Explain this exchange** redacts the selection in the browser and shows exactly what would be sent to Anthropic. Nothing leaves the page until you press **Send to Claude**, which uses your own Anthropic API key. **Copy redacted prompt** copies the same redacted prompt and needs no key.

- The key stays in memory, or in this tab's sessionStorage for 2 hours when you tick Remember. It is sent only to `api.anthropic.com` and never bundled. Loading another file or leaving the APDUs tab clears the in-memory key, while switching between Translated and Raw keeps it; a remembered key stays until it expires or you press **Clear key**.
- The payload is built from scratch out of registry names, validated values (hex bytes, versions, bounded integers) and typed placeholders. Never sent:
  - `exportLogsMeta` (user id, env values, account ids), log messages, error texts, stacks and URLs;
  - addresses, public keys, signatures, transaction data and messages, which become placeholders. Derivation paths keep only a known purpose, coin type and BIP44 change level in clear; their other levels and chain ids become tags from a key made fresh for each request;
  - any data of blocked commands: secure channel and certificates, device name, lock screen, app storage, contacts, some Bitcoin commands, the Exchange and Ledger Sync apps, and dashboard commands outside a short allowlist. The Exchange, Ledger Sync and Bitcoin blocks follow the app the device reported, including an app that the Exchange app hosts as a library, whatever command table the decoder picked. A blocked command sent over several exchanges goes as one item, without its chunk count, P1 or P2;
  - the data of an exchange whose app was not observed in the logs (lengths only);
  - seed-related onboarding fields (`seFlags`, `recoverState`, `numberOfWords`, `onboardingState`) and the API key itself.
- Sent by design: the device model, app versions, the command sequence, relative timings and data lengths.
- A leak scan runs on the whole prompt. Any hit blocks both Send and Copy.

### Placement exception

The decoder (`src/pages/logsviewer-apdus/`) and its redaction (`src/pages/logsviewer-apdus/explain/`) are Ledger logic, which [structure-flow](../../.agents/skills/structure-flow/SKILL.md) keeps out of apps. They stay here because the Logs Viewer is their single consumer. Exit condition: when a second consumer appears, move the decoder and the redaction to `features/platform/`. The Claude client already lives in [`@shared/ai-claude`](../../shared/ai-claude/README.md).

---

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/basic-features/font-optimization) to automatically optimize and load Inter, a custom Google Font.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js/) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
