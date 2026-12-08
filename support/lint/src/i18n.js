// Rationale: support/lint/README.md#i18nextno-literal-string.

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const upstream = require("eslint-plugin-i18next").rules["no-literal-string"];

const ancestorsOf = node => {
  const ancestors = [];
  for (let parent = node.parent; parent; parent = parent.parent) ancestors.unshift(parent);
  return ancestors;
};

// The upstream rule is written for ESLint: it reads `parserServices` and the deprecated
// `context.getAncestors()` and `context.getSourceCode()`, which oxlint's context does not carry.
const noLiteralString = {
  ...upstream,
  create(context) {
    let visited;
    const eslintContext = Object.create(context, {
      parserServices: { value: {} },
      getSourceCode: { value: () => context.sourceCode },
      getAncestors: { value: () => ancestorsOf(visited) },
    });
    const visitor = upstream.create(eslintContext);
    return Object.fromEntries(
      Object.entries(visitor).map(([selector, handler]) => [
        selector,
        node => {
          visited = node;
          handler(node);
        },
      ]),
    );
  },
};

export default {
  meta: { name: "i18next" },
  rules: { "no-literal-string": noLiteralString },
};
