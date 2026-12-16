// ESLint's `no-restricted-syntax`, which oxlint does not ship: each option is an esquery selector
// and the message reported on every node it matches.

export interface Restriction {
  selector: string;
  message?: string;
}

/** The parts of oxlint's rule context the rule reads. */
interface RuleContext {
  options: Restriction[];
  report(descriptor: { node: object; message: string }): void;
}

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
  create(context: RuleContext) {
    const visitor: Record<string, (node: object) => void> = {};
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
