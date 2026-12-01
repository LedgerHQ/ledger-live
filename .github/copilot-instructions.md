# Copilot Automated Reviewer Instructions

- See [`AGENTS.md`](../AGENTS.md) for general repo context
- Use [`.agents/agents/code-reviewer.md`](../.agents/agents/code-reviewer.md) to review the PR
- Architecture gaps CI does not fully enforce live in [`.agents/agents/references/review-rules.md`](../.agents/agents/references/review-rules.md); prioritize those over restating `pnpm lint:arch` failures
- Authors should run `.agents/skills/validate-changes/SKILL.md` before merge; do not duplicate the same arch lint list it already runs
- Read and enforce [AGENTS.md](../e2e/mobile/AGENTS.md) when changes are made to the e2e/mobile directory
- Read and enforce [AGENTS.md](../e2e/desktop/AGENTS.md) when changes are made to the e2e/desktop directory
- Whenever a diff adds the `@smoke` tag to an e2e test, ALWAYS comment as described in [A review MUST challenge every added `@smoke` tag](../e2e/docs/e2e-conventions.md#a-review-must-challenge-every-added-smoke-tag)