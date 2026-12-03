# @features/platform-agent-intent

> [!CAUTION]
> **Status: UNSTABLE**. New package, in active development.

Agent Intent logic and UI shared by the Agent Intent flows:

- `@features/platform-agent-intent`: headless display logic: agent names and avatars, intent summaries and amounts.
- `@features/platform-agent-intent/native`: React Native components: agent avatar, agent source logo, intent row, loading and error states.
- `@features/platform-agent-intent/testing`: `renderWithProviders` for the flows' tests.

An agent is drawn with the agent mark of agent-intent-frontend, read from its profile's `iconRef`. An asset's ticker is guessed from its Ledger id and a token send counts as unavailable, until the asset catalog is wired in.
