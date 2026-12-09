---
name: new-package
description: Land the CODEOWNERS line of a new package under `shared/`, `domain/` or `features/` in its own PR, then scaffold it with the nx generator and finish its README and knip-ready exports. Use when adding a new internal package in the monorepo layers, or when a package still lacks a README status marker or a CODEOWNERS entry.
---

# New package: own, generate, then register

Pick the layer with [structure-flow](../structure-flow/SKILL.md) before running the generator. The
generator writes the tool scripts and presets the layer expects; this skill covers what still belongs
in the package PR.

## 0. Ownership PR first

GitHub requests reviewers from the `CODEOWNERS` of the base branch, so the owning team must be set
before the package code comes in. Danger fails a PR that creates a package nobody owns, or adds its
rule in the same PR ([codeowners-first](../../../tools/danger/README.md)).

Open a PR with only the rule for the package directory in the root [`CODEOWNERS`](../../../CODEOWNERS)
and the package `README.md`, so the rule matches a tracked file. Match a neighbour of the same layer
and team, or resolve owners with [codeownership](../codeownership/SKILL.md):

```bash
node .agents/skills/codeownership/resolve-codeowners.js <path/to/new/file.ts>
node .agents/skills/codeownership/resolve-codeowners.js --check
```

Example:

```text
domain/entity/contact/    @ledgerhq/wallet-xp
```

Generate the package once that PR is merged.

## 1. Generate the package

From the repository root:

```bash
pnpm nx g @ledgerhq/generators:package <name> \
  --layer <shared|domain-entity|domain-api|feature-platform|feature-flow> \
  --platform <logic|web|native|dual> \
  [--description "One line on what the package owns"]
pnpm i
```

You choose **`name`** (kebab-case folder; the layer prefixes the npm name), **`layer`**, and
**`platform`** (a forbidden pair is rejected with the allowed list). Optional **`description`** is
one line for `package.json` and the README title. Every option is defined in
[`tools/nx-plugins/generators/package/schema.json`](../../../tools/nx-plugins/generators/package/schema.json).

The generator creates a placeholder module and test, a pure `export *` barrel, an `internals.ts` stub
per [package-public-api](../package-public-api/SKILL.md), explicit `exports` (no `./*` wildcard),
README with an **UNSTABLE** status callout, tsconfig on the right `@support/tsconfig` archetype, a
one-line jest config on the matching `@support/jest` factory. It writes no `project.json`: a
source-only package has no `build` target, and Nx `^build` reaches its dependencies without one.
Tooling details live in [support-config](../support-config/SKILL.md); change them only when the
generated preset is wrong for the package.

Before adding an `exports` entry, read the `package.json` items of the
[package checklist](../../../docs/new-library.md#package-checklist).

## 2. README and status marker

Replace the generator's one-line description with a short scope: problem solved, main exports, who
consumes it. Keep the status callout directly under the `# Title` heading. Templates and when to move
between STABLE, UNSTABLE and DEPRECATED are in [docs/new-library.md](../../../docs/new-library.md#readme-status-marker).

## 3. Knip

New layer packages start knip-clean: explicit `exports` only, no entry in
[`support/knip/knip.json`](../../../support/knip/knip.json). Dual-platform packages add
`knip.web.config.mjs` and `knip.native.config.mjs` per
[knip-migration](../knip-migration/SKILL.md).

Before the PR merges, run knip on the package alone from that package's directory (or through its
`scripts.unimported` entry when you add one). Command shape, `--directory` hops and dual-platform
passes are in [knip-migration](../knip-migration/SKILL.md); an `unimported` script holding the
command is optional and CI does not run it.

## After the scaffold

| Layer / shape | Read next |
| --- | --- |
| `domain/entity` or `domain/api` | [domain-data](../domain-data/SKILL.md) |
| `features/flow` | [flow-package](../flow-package/SKILL.md) and [mvvm-architecture](../mvvm-architecture/SKILL.md) |
| Platform-split React UI | [universal-components](../universal-components/SKILL.md) |

Review an existing package against the checklist in [docs/new-library.md](../../../docs/new-library.md).

## Validate

Before committing, run [validate-changes](../validate-changes/SKILL.md).
