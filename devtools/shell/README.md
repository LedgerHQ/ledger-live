# @devtools/shell

The shell is the navigation and layout layer of the `devtools/` namespace. It owns the `<DevTools />` entry point that host apps embed, the tool list, the tool routing, the Suspense boundary, and the React context that exposes per-tool props.

It has no tool logic of its own.

## Responsibility

- Render the navigation shell — **web** shows a header, a search field, category tabs (a leading **Recent** tab, shown once a tool was opened, lists the last four tools opened; DevTools always opens on the list, on that tab, and so does the list after leaving a tool, falling back to the first category when nothing was opened yet) and the tools as a list or a grid of tiles (the layout picked lasts for the app session, and search results are always a list), and an open tool takes the header's place; **native** uses a nested
  react-navigation stack (`categories` → `tools` → `tool`)
- Route to the active tool
- Expose `<DevTools config={DevToolsConfig} />` as the single entry point for host apps
- Look each enabled tool up in `@devtools/registry`
- Expose host-provided props to tools via `DevToolsProvider` + `useToolProps`

### Native embedding contract

The native `<DevTools />` is stateless — navigation lives in react-navigation. It
renders a **nested stack navigator** and therefore requires:

- a host-provided `NavigationContainer` somewhere above it (one per app — the shell
  never creates its own), and
- the host to pass header chrome via the `screenOptions` prop (a custom `header`),
  mirroring how `apps/ledger-live-mobile` configures its navigators. Screens are
  body-only and set their title with `navigation.setOptions`.

Navigation — including **leaving** DevTools — is the host's concern: the back button
pops within the stack, and on the root screen (where there is nothing to pop) the
host's header provides the exit affordance. The shell exposes no `onQuit`; the host
wires quit into the header it passes via `screenOptions`, the same way
`apps/ledger-live-mobile` owns the header's close button.

When the host passes `initialToolId`, the stack starts on the `tool` screen alone.
Back then has nothing to pop, so the host's header leaves DevTools and returns to
the screen that opened it.

This adds `@react-navigation/native`, `@react-navigation/native-stack` and
`react-native-screens` as (optional, native-only) peer dependencies.

The shell is tool-agnostic — it imports no tool packages. Tool metadata and the `DevToolsConfig` union type live in `@devtools/registry`.

## Public API

```ts
import {
  DevTools,
  DevToolsProvider,
  useToolProps,
  type DevToolsProps,
  type DevToolsBaseProps,
  type DevToolsConfig,
} from "@devtools/shell";
```

- `@devtools/shell/workspace` — web-only entry for the Browser workspace (`WorkspaceLayout`). Only `apps/web-tools` may import it, and nothing outside `src/workspace/` imports from it, so Desktop and Mobile never bundle it (`DEVTOOLS_WORKSPACE` in `constraints.js`, checked by `pnpm lint:boundaries`).
  - `@devtools/shell/workspace/url` holds the URL functions alone, with no UI, for a host that only needs to read or write the URL.
  - `normalizeWorkspaceState(state, knownTools)` keeps a navigation coherent (`active` is a tab, `split` is another tab), given any `{ has(id) }`.
  - `parseWorkspaceSearch(search)` and `toWorkspaceSearch(state, base?)` read and write `?tool=env&tabs=a,b&split=a`, and leave the params they do not own (such as `host`) untouched.
  - `<WorkspaceLayout>` keeps its navigation in memory (`defaultNavigation`), or the host owns it with `navigation` and `onNavigationChange(next, { history })`: `push` when an open or a focus changes the active tool, `replace` otherwise. The workspace shows what the host passes normalized and does not report it: the next change carries the normalized navigation.
- `<DevTools config={DevToolsConfig} />` — root component. Each platform's `DevToolsProps` extends the shared `DevToolsBaseProps` (`config`, `footer`, `initialToolId`) with platform-only props: the web build adds `onClose?: () => void` and `hidesHeader?: boolean`, which drops the header above the tool list for a host that already names DevTools, such as its own window; the native build (exported from `index.native.ts`) adds `screenOptions?: NativeStackNavigationOptions` for host header chrome. Shared, cross-platform code should type against `DevToolsBaseProps`.
- `initialToolId?: ToolId` — opens DevTools directly on that tool. An id missing from `config`, or not targeting the platform, is ignored: native starts on the categories list and web on the tool list. Both builds read it on mount only, so a host that changes it remounts `<DevTools />` with a `key`. On web it is added to the recent tools, so the next DevTools opened without it starts on the tool list; its back button calls `onClose` when there is one, and returns to the tool list otherwise. On native, back leaves DevTools (see [Native embedding contract](#native-embedding-contract)).
- `DevToolsProvider` — context provider that maps `id → config` for the rendered tools.
- `useToolProps(id)` — returns the unknown-typed config the host passed for `id`, or `undefined`.
- `DevToolsConfig` is re-exported from `@devtools/registry` for convenience.

## Usage

Pass a `config` array (`{ id, config }` per enabled tool, in display order).

### Web

```tsx
import { DevTools } from "@devtools/shell";

<DevTools config={[{ id: "feature-flags", config: featureFlagsProps }]} />;

<DevTools config={config} initialToolId="feature-flags" key="feature-flags" />;
```

### Native

The native build is stateless and renders a nested stack, so the host owns the
`NavigationContainer` and provides the header via `screenOptions`:

```tsx
import { DevTools } from "@devtools/shell"; // resolves to index.native
import { NavigationContainer } from "@react-navigation/native";

<NavigationContainer>
  <DevTools
    config={[{ id: "feature-flags", config: featureFlagsProps }]}
    screenOptions={{ header: MyHeader }}
  />
</NavigationContainer>;
```

## Package layout

```
shell/
├── src/
│   ├── DevTools/            # <DevTools /> entry point (web + native)
│   │   └── screens/         # native route screens (categories, tools, tool)
│   ├── components/          # Shell UI components (incl. Loading)
│   ├── context/             # DevToolsProvider, useToolProps
│   ├── hooks/               # Shell hooks (navigation, storage)
│   ├── utils/               # Pure helpers (platform filter)
│   ├── categoryConfig.ts    # Category metadata
│   ├── index.ts             # Web exports
│   └── index.native.ts      # Native exports
├── jest/                    # Test helpers and mocks
├── addTool.md               # Step-by-step guide for adding a new tool
├── package.json
└── tsconfig.json
```

