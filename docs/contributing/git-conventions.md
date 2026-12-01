# Git conventions

This is the canonical guidance for Git conventions in this repo.

Our Git history should always surface the **type**, **scope** and description of changes,
and when possible, link to a Jira ticket.

## Summary

The structure is required for **commit messages** and **PR titles** and optional for **branch names**.

Structure:

```text
commit message:  <type>(<scope>): <description>
PR title:        <type>(<scope>): <description> (<optional-ticket>)
branch name:     <type>/<scope>-<ticket>-<short-description>
```

Valid examples:

```text
commit message:  feat(ui): add dark mode toggle
PR title:        feat(ui): add dark mode toggle
PR title:        feat(ui): add dark mode toggle (LIVE-1234)
branch name:     feat/ui-LIVE-1234-add-dark-mode-toggle
```

Invalid examples:

```text
commit message:  feat: add dark mode toggle
PR title:        feat: add dark mode toggle (LIVE-1234)
```

## Type

Types are listed in [commitlint.types.js](../../commitlint.types.js):

- `build`
- `chore`
- `ci`
- `docs`
- `feat`
- `fix`
- `perf`
- `refactor`
- `revert`
- `style`
- `test`

Do not use the legacy `bugfix` or `support`. Use `fix` for bug fixes and `chore` for maintenance or support work.

## Scope

Scopes give context around the changes. They name the concern, domain or feature related to the work.

Examples:

- `architecture`
- `coin-evm`
- `counter-values`
- `e2e`
- `portfolio`
- `swap`

Avoid multiple scopes – prefer a single more informative value, e.g. use `portfolio` rather than `desktop,mobile`.

Avoid broad scopes – prefer specifics, e.g. use `coin-modules` instead of `shared`.

Do not use ticket IDs as scope: `fix(LIVE-1234)` is not a valid scope.

## Tickets

Internal contributions should be related to a Jira ticket. If a ticket does not exist you should create one. If you are making an open source contribution, create a Github issue instead.

Mention only the one ticket a PR delivers, in its title, branch, description and commits. Do not mention any other `LIVE-*` key (parent epic, related, follow-up or past work): automation notifies every ticket mentioned, so each stray key pings its watchers. To reference past work, link its pull request (`#1234`) instead. Keep the ADR line empty unless the PR implements or changes an ADR.

## Description

A short description of the changes. This should add to the information provided by type and scope.

## Branch names (optional guidance)

e.g. `feat/ui-LIVE-1234-add-dark-mode-toggle`

Use kebab-case, keep branch names short and keep each branch focused on one concern.

_Rules are not enforced on branch names. Following this structure is entirely optional._

## Commit messages

e.g. `feat(ui): add dark mode toggle`

Rules:

- `type` and `scope` are required.
- `description` is imperative, lowercase and has no trailing period.
- Keep the subject line at or below 72 characters.
- Keep each body and footer line at or below 100 characters.
- A line with an issue reference (`#123`) starts the footer, so put a blank line before it.
- Do not use gitmoji.
- Keep commits small, isolated and meaningful.
- Never mix refactor, fix and feature work in a single commit.
- Do not use `--no-verify` when committing or pushing. Fix hook failures; if a hook is broken, surface it.

Use `pnpm commit` to create a valid commit message, using tab-completion for type.

Use `pnpm commitlint --from <target-branch>` to check every commit on the branch.

### When the commit hook cannot run

The commit-msg hook ([hk.pkl](../../hk.pkl)) runs `pnpm commitlint`. In a fresh worktree it fails when mise cannot trust the worktree's `mise.toml` (for example inside an agent sandbox) or when `node_modules` is not installed. Fix the cause: trust the config or install dependencies. If that is not possible, say so, check the message with another checkout's `node_modules/.bin/commitlint` run from this worktree, and mention the skipped hook in the pull request.

## Pull request titles

e.g. `feat(ui): add dark mode toggle (LIVE-1234)`

Pull request titles use the same structure as commit messages, with the option of a Jira ticket at the end.

A GitHub workflow may automatically prepend a prefix based on PR labels (possible values `[LWD] `, `[LWM] ` or `[LWDM] `). Leave that prefix in place if automation adds it.

The max length of the PR title is 72 characters. With the potential of a 7-character prefix, write titles that are 65 characters or less.

When creating a merge commit, use a valid pull request title because it is used for the merge commit message.
