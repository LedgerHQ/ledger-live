# @devtools/modular-drawer

Debug controls for the Modular Drawer, one section per concern:

- **Feature flag**: turns the app's `lldModularDrawer` or `llmModularDrawer` flag on or off.
- **Entry point**: the controls the host declares (`controls`), such as the desktop entry point or the mobile account selection toggles.
- **Drawer configuration**: the element shown on the left and right of the asset rows and the network rows.
- **Actions**: one button per host action. Each receives the chosen elements.

The tool owns the chosen elements only. Opening a drawer is app routing: the host passes `controls` and `actions` as the `trigger` of `useModularDrawerToolProps` in `@devtools/bindings`.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)).
