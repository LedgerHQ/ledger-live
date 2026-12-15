// eslint-plugin-i18next under oxlint. The plugin is written for ESLint 8: it reads
// `context.parserServices`, only to find a Vue template visitor, and calls `context.getAncestors()`
// for the node being visited. oxlint has neither, so the rule gets a context that adds both.

import { createRequire } from "node:module";

interface Node {
  parent?: Node | null;
}

type Visitor = Record<string, (node: Node) => void>;

interface Rule {
  create(context: object): Visitor;
}

const require = createRequire(import.meta.url);
const plugin: { rules: Record<string, Rule> } = require("eslint-plugin-i18next");

/** Its ancestors, the root first, as ESLint 8 returns them. */
function ancestorsOf(node: Node): Node[] {
  const ancestors = [];
  for (let parent = node.parent; parent; parent = parent.parent) ancestors.unshift(parent);
  return ancestors;
}

/** The rule, created over a context that has the ESLint 8 members it reads. */
function withEslint8Context(rule: Rule): Rule {
  return {
    ...rule,
    create(context) {
      let current: Node | undefined;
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
          (node: Node) => {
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
