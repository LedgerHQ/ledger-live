# @devtools/contacts

Debug controls for the Contacts feature flag, one section per concern:

- **Feature flag**: turns the app's `lwdContacts` or `lwmContacts` flag on or off.
- **Feature parameters**: the `newBadge` switch, locked while the flag is off.
- **Eligible address families** and **Excluded currency IDs**: edit the lists, with presets for the families.
- **Feature introduction**: shows the Contacts introduction again by clearing its dismissed state.
- **Contacts data**: loads sample contacts or contacts from the send history, clears them, or resets the flag override.
- **Feature flag value**: the feature as the app reads it, overrides included.

The tool owns no state. The flag, its parameters and the data actions come from `useContactsToolProps` in `@devtools/bindings`.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)).
