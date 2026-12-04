---
name: settings-debug-routing
description: Choose where a Ledger Wallet developer or debug tool runs and wire its navigation on desktop or mobile. Use when adding or reviewing a QA tool, linking to DevTools from Settings Debug, or routing a standalone debug page.
---

# Place and route developer and debug tools

## 1. Choose where the tool runs

Build new tools in [DevTools](../../../devtools/README.md) by default. When a tool needs app data or a platform API, check whether the host can supply the value or action through [DevTools bindings](../wire-devtool/SKILL.md).

Choose a standalone Settings Debug page when the tool itself must load a library that [DevTools cannot import](../devtools-import-boundary/SKILL.md), or when bindings cannot provide the required platform context. For example, testing a native screen transition may require mounting the screen in the mobile app’s navigation stack.

## 2. Wire the entry point

- **DevTools tool.** Expose it in the DevTools list. Add a shortcut in a Settings Debug section only when a specific workflow needs direct access from that section. Point the shortcut to the existing tool by its DevTools ID.
- **Standalone page.** Give the page a route on each supported platform. Reuse its existing route and [catalog ID](../../../features/flow/settings-debug/src/model/debugNodes.ts) where available, and connect the menu row to that destination.

### Examples

| Entry | Desktop destination | Mobile destination |
| --- | --- | --- |
| Feature flags shortcut | `/devtools?tool=feature-flags` | `ScreenName.DebugDevTools` with `toolId: "feature-flags"` |
| Lottie debugger page | `/settings/debug/lottie` | `ScreenName.DebugLottie` |

For desktop, see the [shortcut routes](../../../apps/ledger-live-desktop/src/mvvm/features/Settings/sections/debugScreenRoutes.ts) and [standalone page registry](../../../apps/ledger-live-desktop/src/mvvm/features/Settings/sections/debugPages.tsx). Mobile maps both kinds of entry in its [route table](../../../apps/ledger-live-mobile/src/mvvm/features/Settings/sections/debug/debugScreenRoutes.ts).

## 3. Verify navigation from the menu

Open the actual menu row on each supported platform. For a shortcut, verify that DevTools selects the intended tool. For a standalone page, assert the active route and a control unique to the tool, then use Back and verify the parent menu. If the tool already has a legacy Developer URL, exercise that entry point too. See the [desktop Debug navigation tests](../../../apps/ledger-live-desktop/src/mvvm/features/Settings/__integrations__/Debug.integration.test.tsx).
