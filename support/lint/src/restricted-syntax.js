// ESLint's `no-restricted-syntax`, which oxlint does not ship: each option is an esquery selector
// and the message reported on every node it matches.

/** @typedef {{ selector: string, message?: string }} Restriction */

const noRestrictedSyntax = {
  meta: {
    schema: {
      type: "array",
      items: {
        type: "object",
        properties: { selector: { type: "string" }, message: { type: "string" } },
        required: ["selector"],
        additionalProperties: false,
      },
    },
  },
  /** @param {{ options: Restriction[], report(descriptor: object): void }} context */
  create(context) {
    /** @type {Record<string, (node: object) => void>} */
    const visitor = {};
    for (const { selector, message } of context.options) {
      const text = message ?? `Using '${selector}' is not allowed.`;
      const previous = visitor[selector];
      visitor[selector] = node => {
        previous?.(node);
        context.report({ node, message: text });
      };
    }
    return visitor;
  },
};

export default {
  meta: { name: "restricted-syntax" },
  rules: { "no-restricted-syntax": noRestrictedSyntax },
};
