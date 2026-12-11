// eslint-plugin-i18next under oxlint. The plugin is written for ESLint 8: it reads
// `context.parserServices`, only to find a Vue template visitor, and calls `context.getAncestors()`
// for the node being visited. oxlint has neither, so the rule gets a context that adds both.

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const plugin = require("eslint-plugin-i18next");

/** @typedef {{ parent?: Node | null }} Node */

/**
 * @param {Node} node
 * @returns {Node[]} its ancestors, the root first, as ESLint 8 returns them
 */
function ancestorsOf(node) {
  const ancestors = [];
  for (let parent = node.parent; parent; parent = parent.parent) ancestors.unshift(parent);
  return ancestors;
}

/**
 * @param {{ create(context: object): Record<string, (node: Node) => void> }} rule
 * @returns {object} the rule, created over a context that has the ESLint 8 members it reads
 */
function withEslint8Context(rule) {
  return {
    ...rule,
    create(context) {
      /** @type {Node | undefined} */
      let current;
      const eslint8Context = new Proxy(context, {
        get(target, key) {
          if (key === "parserServices") return {};
          if (key === "getAncestors") return () => (current ? ancestorsOf(current) : []);
          return Reflect.get(target, key, target);
        },
      });
      const visitor = rule.create(eslint8Context);
      return Object.fromEntries(
        Object.entries(visitor).map(([selector, handler]) => [
          selector,
          /** @param {Node} node */
          node => {
            current = node;
            handler(node);
          },
        ]),
      );
    },
  };
}

export default {
  meta: { name: "i18next" },
  rules: Object.fromEntries(
    Object.entries(plugin.rules).map(([name, rule]) => [name, withEslint8Context(rule)]),
  ),
};
