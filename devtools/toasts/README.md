# @devtools/toasts

Cards that trigger every toast case of the desktop app, to test them by hand. Web only.

- **Toasts the app shows**: the persistent "Transaction sent" toast with its View details action, and the developer mode toast.
- **Appearances**: info, success, warning, error and loading.
- **Behaviour**: custom duration, persistent, no close button, long title, error with action.
- **Lifecycle**: loading then updated, promise resolved or rejected, a queue past the three visible slots, dismiss all.

The tool owns no state. Its one prop, `broadcast`, comes from the host: the desktop passes the real `useBroadcastOperationToast` with one of your operations, so View details opens the real operation drawer. With no operation in the app, the case is disabled and says why.

Imports no `@devtools/*` package, as any tool ([import boundaries](../../.claude/skills/devtools-import-boundary/SKILL.md)).

<!-- CI test, do not merge -->
