# @features/flow-settings-debug

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

The Debug menu of the new Settings of Ledger Wallet (Settings 4.0), behind the `newSettings` flag:
a hub of categories with a search, and the tools of each category. Mobile and desktop share the
catalog and the wording; each app maps a tool to its own screen. The legacy Settings stay in the
apps, untouched, until the flag reaches 100%.

## The catalog

`src/model/debugNodes.ts` is the only list of categories and tools: id, icon, platforms, tags and
display order. Everything else derives from it: the ids, the platform-specific screen ids
(`DebugScreenId<"mobile">`), the icon keys, the i18n keys, the search and the hub.

- A **category** has a menu, or redirects to one of its tools (Devtools opens DevTools directly).
- A **tool** is `mobileTool(...)`, `desktopTool(...)` or `sharedTool(...)` (mobile and desktop),
  with optional tags.
- A **leading tool** is `leadingSharedTool(...)`: its menu lists it before the settings rows of the
  category, the other tools after them.

`resolveDestination(node, platform)` follows redirects and returns what the app opens: `hub`,
`menu` or `screen`. The package never navigates: the app provides `DebugNavigationPort.open`, and
maps each `screen` to a route or an address, or on desktop to a modal that takes no data or a
drawer. Both maps are typed on the screens of their platform, so a tool without a target does not
compile.

The leading tools of Configuration (Feature flags, App toggles, Environment variables, Coin config) are
shortcuts: each opens DevTools on one of its tools. The package knows only their screen ids; the
app maps each one to DevTools and the id of the tool to open.

The "More ..." tools open the legacy menu of a category, for the rows that have no screen of their
own. Moving a tool into this package means changing its target in the app.

A category lists its tools in the order of the catalog, unless it is an `alphabeticalMenuSection`
(Features and flows): its menu then sorts the rows by title in the user's language, so a new tool can
go anywhere in its list, and a leading tool cannot go there. The "More ..." tools, listed in
`LEGACY_MENU_ENTRIES` of `src/model/debugCatalog.ts`, stay last.

## Search

Search matches every query word, in any order, against a visible tool or setting title. Exact words
rank first, then prefixes, then substrings. From three letters, a word can also skip letters or swap
two adjacent ones within a title word. Inline settings stay usable in the results.

## Port

`DebugPort` is what the app provides:

- `navigation`, a `DebugNavigationPort`: `open(destination)` for a `hub`, a `menu` or a `screen`.
- `settings`, a `SettingsDebugPort`: `values.userId` (a redacted `UserId`, exported only by
  `hooks/useSettingsDebugRows.ts`, the file allowed in
  `domain/entity/client-identity/export-rules.json`), `values.analyticsConsole`,
  `values.themeToggle`, `values.recoverDeeplinks`, `values.mockServerTransport`,
  `values.jsThreadMonitor`, the env values of Configuration below, and
  `setValue({ key, value })`, which the app stores.
- `resetOnboardingState?()`, `skipOnboarding?()`: optional actions of Configuration.

The user id shows in Information, the two toggles and the Recover deeplinks environment in
Configuration. `values.recoverDeeplinks` is the `protectId` of the app's Recover feature flag
(`protectServicesMobile` or `protectServicesDesktop`) and whether it is the production one: the app
turns the production deeplinks on with a flag override, and off by removing it. The row is hidden
when the app has no such flag.

`resetOnboardingState` and `skipOnboarding` are optional actions: the Configuration rows of the same
name run them, and are hidden when the app does not provide them, as desktop does. The app sets the
onboarding as never completed or as completed, then restarts. Reset is tagged as erasing data.

`values.mockServerTransport` is the Mock server transport toggle of Connectivity. The app turns the
device mock server transport on or off, and restarts if it needs to. The row is hidden when the app
leaves it undefined, as mobile does. Connectivity shows on desktop because the catalog lists this row
in it (`SETTINGS_DEBUG_ROWS`), even when the row is hidden.

Configuration also holds the env rows of the legacy Experimental settings, each bound to its env
variable by the app: `extendedAccountSearch` (`SCAN_FOR_INVALID_PATHS`, hidden when undefined, as
on mobile), `forceProvider` (`FORCE_PROVIDER`, a stepper; the app also sets the provider of the
Device Management Kit), `eip1559MinimumFeesGate` (`EIP1559_MINIMUM_FEES_GATE`, shown as a
"Deactivate" switch), `eip1559PriorityFeeLowerGate` (`EIP1559_PRIORITY_FEE_LOWER_GATE`, a ratio the
row steps as a percentage), `eip1559BaseFeeMultiplier` (`EIP1559_BASE_FEE_MULTIPLIER`, a
stepper from 0 to 10 by 0.1) and `networkLogs` (`ENABLE_NETWORK_LOGS`).

`values.hideExperimentalHeader` is the Hide Developer mode banner toggle of Configuration. The app
hides or shows its experimental header. The row is hidden when the app leaves it undefined, as
desktop does.

`values.jsThreadMonitor` is the JS thread monitor toggle of Performance. The app shows or hides the
JS thread stall overlay. The row is hidden when the app leaves it undefined, as desktop does.

Each row of `SETTINGS_DEBUG_ROWS` lists its `platforms`, like a tool. A section shows on a platform
when it has a tool or a settings row of that platform: the JS thread monitor is mobile only, so
desktop has no Performance section. Reset and Skip onboarding are mobile only too.

## Tools in this package

A tool whose screen lives here gets its port from the app's own code. Mobile renders it on a route of
its own, desktop as a page of the Debug section inside `DebugToolPage`. The package never imports
`libs/`.

`PostOnboardingTool` (Features and flows, both platforms) replaces the two legacy post-onboarding
testers, which stay in the apps until the flag reaches 100%. Its `PostOnboardingToolPort`:

- `onboardingDate`, `setOnboardingDate(date | null)`: the post-onboarding date of the store.
- `startPostOnboarding({ device, mock })`: starts the hub for Stax, Europa or Apex, mock or real.
  The app picks its fallback and whether Recover shows.
- `openHub?()`, `setRecoverState?(state)`: optional. Their rows are hidden when the app does not
  provide them; only mobile has a local Recover state.

The tool has no header: the navigation header shows its title on mobile, `DebugToolPage` on desktop.

Features and flows tools, mobile only (from `./native`), take what the app owns through their props:

- `SwapTool`: `disabledProviders` and `onDisabledProvidersChange(providers)`. The app stores them in its swap config.
- `SnackbarsTool`: `pushToast({ id, title })`. The app turns it into a success toast of its store.
- `TooltipTool`: `renderTooltipLabel({ label, tooltip })`. The app renders its own tooltip label, the component under test.
- `TermsOfUseTool`: `onReset()`, run when the tool opens and on Reset, and `termsOfUseUpdate`, the app's update modal.
- `StartTourTool`: `onOpenProductTour()`, `onOpenQ2Tour()` and `onOpenQ3Tour()`. The app navigates to the tour debug screens.

- `TransactionsAlertsTool`: the two flags, `chainwatchBaseUrl` and `fetchChains()`. The app asks Chainwatch with the redacted user id, which never reaches the package.

- `VideosTool`: `videoKeys` and `renderVideo({ videoKey, resizeMode })`. The app owns the video player and the video files.

- `LottieTool`: `deviceModels`, `getAnimationKeys(modelId)` and `renderAnimation({ modelId, animationKey, theme })`. The app owns the Lottie player and the animation files.


`InfoStateTool` (Features and flows, both platforms) is the playground of the shared `InfoState` layout:
the preset, size, which parts show (title, description, banner, CTAs) and long copy, then a preview and
a tone cycle. It needs no port: the preview opens in a dialog on desktop and a bottom sheet on mobile,
and the app only mounts it. The legacy Developer page and the old mobile screen render this one.

`CustomLockScreenTool` shares one device picker between the tester and graphical assets.
Both apps provide `launch(model)` to start the custom-image flow and `renderAssets(model)`
to preview the production graphics for the selected device.

`AddAccountTool` (Features and flows, desktop only, from `./web`) runs the shared Add Account flow for a currency on a
real device. The package owns the shell: the currency picker, the count of added accounts and Leave. The
flow stays in `@features/flow-account-add`, mounted by the app through `renderFlow({ currencyId, onComplete,
onCancel })`, which the tool scopes to the run it started: a flow it replaced cannot close the new one. Its
`AddAccountToolPort` is `currencies`, the ones the app can run.

`MockAccountsTool` (Mock accounts section, both platforms, from `./web` and `./native`) is also what the
legacy "Generate mock accounts" row of the desktop Developer page shows, with the same port, until the flag
reaches 100%. Mobile mounts it on a route of its own; the legacy Generators screens stay until then. It
has a custom generation (pick currencies, add token ids) and four presets, with the same view-model on
both platforms and one view per platform. Every generation replaces the accounts of the wallet,
after a confirmation. Props: `port` and `onBack?`, which shows a header with a back arrow (desktop; the
mobile navigation header shows the title). Its `MockAccountsToolPort`:

- `currencies`: the currencies the custom generation offers, in display order.
- `stablecoinAccountsCount`, `stockAccounts` (`{ count, isLoading }`): the counts of the presets.
  The stocks preset is disabled while loading or when there is no stock.
- `generate(request)`: generates the accounts of a `MockAccountsRequest` (`custom`, `random`,
  `empty`, `stablecoins` or `stocks`), replaces the wallet's accounts and resolves with how many it
  generated. A rejection shows an error.

`RemoveAllAccountsRow` (Mock accounts section, both platforms) is the "Remove all accounts" row:
both apps pass it as a child of the Mock accounts `DebugSectionMenu`, after a destructive
confirmation. Props: `removeAllAccounts()`, which the app implements by clearing the accounts of its
store. The sheet stays open, both actions disabled, until it settles.

## Exports

| Export                                                       | Purpose                              |
| ------------------------------------------------------------ | ------------------------------------ |
| `DebugHub`, `DebugSectionMenu`                               | The hub and one category             |
| `PostOnboardingTool`                                         | The post-onboarding tool             |
| `InfoStateTool`, `InfoStateToolProps`                        | The InfoState playground             |
| `RemoveAllAccountsRow`, `RemoveAllAccountsRowProps`          | The "Remove all accounts" row        |
| `AnalyticsConsole`, `AnalyticsConsoleProps`, `parseSegmentPayload` | Floating analytics event overlay and Segment payload parser |
| `DebugPort`, `DebugNavigationPort`, `PostOnboardingToolPort` | What the app provides (types)        |
| `MockAccountsToolPort`, `MockAccountsRequest`                | What the mock accounts tool needs    |
| `resolveDestination`, `toDebugPath`, `parseDebugPath`        | Destination and address of a node    |
| `isOpenableMenu`, `DebugScreenId`, `DebugSectionId`, `DebugEntryId` | Route guards and catalog ids  |

## Desktop only: `@features/flow-settings-debug/web`

`DeviceOnboardingQaTool` is the device onboarding QA panel: the switches that feed the onboarding
machine, the Connect button, the last exit and the funnel slot. It runs `useDeviceOnboardingRun`
from `@features/platform-device-onboarding`. Its props are `port`, `renderFunnel(funnel)` (the app
mounts the funnel, `funnel` being a `DeviceOnboardingQaFunnelProps`) and the optional `onBack` and
`testID`. Its `DeviceOnboardingQaToolPort`, generic over the device type:

- `dmk`, `connector`, `createPorts`: the Device Management Kit, the device connector and the ports
  factory the run needs. The app owns them because they depend on its device stack.
- `initialMachineInputs`: the starting state of the three machine switches.
- `isReadOnly`: whether no device was onboarded yet, reported to the funnel at entry.
- `useRunHost(run)`: a stable hook the tool calls on every render with the `OnboardingRun`, for what the
  app does around the run, such as handing an OS update to its own drawer.

`AppJsonImporter` is the "Load app.json" row. The desktop app passes it as a child of the Mock accounts
`DebugSectionMenu`, which shows the children of a section after its catalog rows, in the same
container. It is not part of the catalog, so mobile has no such capability. Props: `importAppJson(content)`, which takes the text of the file, resolves with
`{ importedCount, failedCount }` and rejects with an Error whose message the row shows. The app owns
the parsing and the store updates.

`DebugToolPage` frames a tool the desktop app shows inside the new Settings, at
`/settings/debug/<tool>`: the title of the tool in the catalog, a back arrow that opens the menu of
its category through `DebugNavigationPort.open`, then the tool as `children`. Props: `tool` (a
`DebugScreenId<"desktop">`), `navigation` and `children`. The app maps each such tool to its content
in `apps/ledger-live-desktop/src/mvvm/features/Settings/sections/debugPages.tsx`; the content has no
header of its own.

`LottieDebugger` previews the device animations: a device model select, an animation select over
`LOTTIE_ANIMATION_KEYS`, and the animation in light and dark, with a hint when two keys share one
animation. The package knows neither the devices nor the animation files, so the app injects them:

- `deviceModels`: `{ id, name }` of each model, in the order of the select, and
  `initialDeviceModelId`.
- `getAnimation(modelId, theme, key)`: the animation of a model, `light` or `dark`, or null.
- `AnimationPlayer`: the component that plays what `getAnimation` returns, as `animation`.

The component is generic over the model id and the animation type, so the app passes its own
lookup and player unchanged, and a key of `LOTTIE_ANIMATION_KEYS` the app does not have does not
compile.

## Consumers

- Mobile: `apps/ledger-live-mobile/src/mvvm/features/Settings/sections/debug/`, from the Debug row
  of the Settings home.
- Desktop: `apps/ledger-live-desktop/src/mvvm/features/Settings/sections/debug.tsx`, in the Debug
  tab, in developer mode. `sections/mockAccountsTool/` holds the mock account generators and their
  `MockAccountsToolPort` adapter.
