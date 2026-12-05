# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Agent Intent logic and UI shared by the Agent Intent flows:

- `@features/platform-agent-intent`: headless display logic: agent names and avatars.
- `@features/platform-agent-intent/native`: React Native components: agent avatar, loading and error states.
- `@features/platform-agent-intent/testing`: `renderWithProviders` for the flows' tests.

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`.
