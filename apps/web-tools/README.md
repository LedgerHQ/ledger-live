# Web Tools

Internal web app for Ledger Wallet developers, hosted at [live.ledger.tools](https://live.ledger.tools/).

It is converging on [DevTools](../../devtools/README.md): add new tools as `devtools/*` packages, not as pages here.

## Pages

- `/dev-tools`: the DevTools shell. It can also drive a desktop or mobile app remotely, through the [relay](../../devtools/relay/README.md).
- `/logsviewer`: inspect the logs exported from Ledger Wallet. Customer Support uses it too.
- `/trustchain`: [Ledger Sync playground](../../docs/ledger-sync/cookbook.md#test-on-the-web-tools-playground).
- `/pnl-calculator`: simulate profit and loss scenarios.
- `/firmware-app-deployments`: which version of each device app is published, per device, provider and OS.

## Run it

From the repository root:

```sh
pnpm build:web-tools       # builds the app and the libraries it needs; run it once first
pnpm web-tools dev         # http://localhost:3000
pnpm web-tools dev:open    # same, and opens /dev-tools
pnpm web-tools remote      # the DevTools relay alone
pnpm web-tools dev:remote  # dev server and relay together
```

To start an app with them, use `pnpm dev:lld:remote` or `pnpm dev:llm:remote`.

The app is built with [Rsbuild](./rsbuild.config.ts). `pnpm web-tools preview` serves the production build.

## Deployment

CI deploys to Vercel with [build-web-tools-reusable.yml](../../.github/workflows/build-web-tools-reusable.yml): `develop` goes to production, and a pull request that affects this app gets a preview.
