// Rationale: support/lint/README.md#ledger-i18nno-literal-wording.

const UI_TEXT_NAME =
  /^(?:title|subtitle|label|description|placeholder|heading|body|text|alt|accessibilityLabel|accessibilityHint|aria-label|aria-description)$|^cta(?:$|[A-Z_])|(?:Label|Title|Description|Text|Placeholder)$/;
// `errorLabel` names a signature in an error message, which is not copy.
const NOT_TEXT_NAME = /Key$|^errorLabel$/;
const HAS_LETTER = /\p{L}/u;
// A word, not a sentence, that holds a separator or a camelCase hump is an id or a translation key.
const KEY_LIKE = /^\S+$/;
const KEY_SEPARATOR_OR_HUMP = /[._:/-]|\p{Ll}\p{Lu}/u;
// The properties that tell an object is the definition of a device intent, whose `label` is logged.
const INTENT_DEFINITION_MARKER = "requiresConnectedDevice";
const INTENT_DEFINITION_FACTORY = /^create\w*IntentDefinition$/;

const SCHEMA = [
  {
    type: "object",
    properties: {
      words: {
        type: "object",
        properties: { exclude: { type: "array", items: { type: "string" } } },
        additionalProperties: false,
      },
    },
    additionalProperties: true,
  },
];

/**
 * @param {string} name
 * @returns {boolean} whether a property or attribute of this name holds text a user reads
 */
export function isUiTextName(name) {
  return !NOT_TEXT_NAME.test(name) && UI_TEXT_NAME.test(name);
}

const TYPE_WRAPPERS = new Set([
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "ParenthesizedExpression",
]);

/** @param {any} node */
function withoutTypeWrapper(node) {
  while (node && TYPE_WRAPPERS.has(node.type)) node = node.expression;
  return node;
}

/**
 * The nodes a value can evaluate to when it is picked among several: the branches of a conditional
 * and the operands of `||`, `??` and `&&`.
 *
 * @param {any} node
 * @returns {Generator<any>}
 */
function* alternatives(node) {
  const value = withoutTypeWrapper(node);
  if (value?.type === "ConditionalExpression") {
    yield* alternatives(value.consequent);
    yield* alternatives(value.alternate);
  } else if (value?.type === "LogicalExpression") {
    yield* alternatives(value.left);
    yield* alternatives(value.right);
  } else {
    yield value;
  }
}

/**
 * The text of a string literal, or of a template literal without substitution, through a type
 * assertion; `null` for any other node.
 *
 * @param {{ type?: string, value?: unknown, expressions?: unknown[], quasis?: { value?: { cooked?: string | null } }[] } | null | undefined} node
 * @returns {string | null}
 */
function fixedText(node) {
  node = withoutTypeWrapper(node);
  if (node?.type === "Literal") return typeof node.value === "string" ? node.value : null;
  if (node?.type === "TemplateLiteral" && node.expressions?.length === 0) {
    return node.quasis?.[0]?.value?.cooked ?? null;
  }
  return null;
}

/** @param {{ words?: { exclude?: string[] } } | undefined} options */
function wordingTest(options) {
  const excluded = (options?.words?.exclude ?? []).map(pattern => new RegExp(`^(?:${pattern})$`));
  return text => {
    const trimmed = text.trim();
    if (!HAS_LETTER.test(trimmed)) return false;
    if (KEY_LIKE.test(trimmed) && KEY_SEPARATOR_OR_HUMP.test(trimmed)) return false;
    return !excluded.some(pattern => pattern.test(trimmed));
  };
}

/** @param {{ type?: string, name?: string, value?: unknown, computed?: boolean } | undefined} key */
function propertyName(key) {
  if (key?.type === "Identifier") return key.name;
  if (key?.type === "Literal" && typeof key.value === "string") return key.value;
  return undefined;
}

/**
 * The names of the `const` declarations of a module whose value is wording, which a property can
 * pass on by name. A declaration nested in a function is not read, and a shadowing name is not told
 * apart.
 *
 * @param {{ body: { type: string, kind?: string, declarations?: { id: { type: string, name?: string }, init?: unknown }[], declaration?: unknown }[] }} program
 * @param {(text: string) => boolean} isWording
 * @returns {Set<string>}
 */
function wordingConstants(program, isWording) {
  const names = new Set();
  for (const statement of program.body) {
    const declaration =
      statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    if (declaration?.type !== "VariableDeclaration" || declaration.kind !== "const") continue;
    for (const { id, init } of declaration.declarations) {
      const text = fixedText(init);
      if (id.type === "Identifier" && text !== null && isWording(text)) names.add(id.name);
    }
  }
  return names;
}

/**
 * Whether a sibling of `property` makes its object a device intent definition: it declares
 * `requiresConnectedDevice`, or it spreads the result of a `create...IntentDefinition()` call.
 *
 * @param {{ parent?: { properties?: any[] } }} property
 * @param {string} name
 * @returns {boolean} whether `property` is the `label` of such an object, which only the logs read
 */
function isIntentDefinitionLabel(property, name) {
  if (name !== "label") return false;
  return (property.parent?.properties ?? []).some(
    sibling =>
      sibling.key?.name === INTENT_DEFINITION_MARKER ||
      (sibling.type === "SpreadElement" &&
        sibling.argument?.type === "CallExpression" &&
        INTENT_DEFINITION_FACTORY.test(sibling.argument.callee?.name ?? "")),
  );
}

const MESSAGES = {
  literal: name =>
    `Hard-coded wording in \`${name}\`: use a translation key, t("feature.some.key"). See .agents/skills/i18n-keys/SKILL.md`,
  child: () =>
    'Hard-coded wording in a JSX expression: use a translation key, t("feature.some.key"). See .agents/skills/i18n-keys/SKILL.md',
  constant: (constant, name) =>
    `\`${constant}\` holds hard-coded wording and feeds \`${name}\`: use a translation key, t("feature.some.key"). See .agents/skills/i18n-keys/SKILL.md`,
};

const noLiteralWording = {
  meta: { schema: SCHEMA },
  create(context) {
    const isWording = wordingTest(context.options?.[0]);
    /** @type {Set<string>} */
    let constants = new Set();

    /** @param {any} value the node assigned to a property or attribute named `name` */
    function checkValue(value, name) {
      for (const alternative of alternatives(value)) {
        const text = fixedText(alternative);
        if (text !== null) {
          if (isWording(text)) {
            context.report({ message: MESSAGES.literal(name), node: alternative });
          }
        } else if (alternative?.type === "Identifier" && constants.has(alternative.name)) {
          context.report({ message: MESSAGES.constant(alternative.name, name), node: alternative });
        }
      }
    }

    return {
      Program(program) {
        constants = wordingConstants(program, isWording);
      },
      Property(node) {
        if (node.parent?.type !== "ObjectExpression" || node.computed) return;
        const name = propertyName(node.key);
        if (name === undefined || !isUiTextName(name) || isIntentDefinitionLabel(node, name))
          return;
        checkValue(node.value, name);
      },
      PropertyDefinition(node) {
        if (node.computed) return;
        const name = propertyName(node.key);
        if (name !== undefined && isUiTextName(name)) checkValue(node.value, name);
      },
      JSXAttribute(node) {
        if (node.name?.type !== "JSXIdentifier" || !isUiTextName(node.name.name)) return;
        const value =
          node.value?.type === "JSXExpressionContainer" ? node.value.expression : node.value;
        checkValue(value, node.name.name);
      },
      JSXExpressionContainer(node) {
        const parent = node.parent?.type;
        if (parent !== "JSXElement" && parent !== "JSXFragment") return;
        for (const alternative of alternatives(node.expression)) {
          const text = fixedText(alternative);
          if (text !== null && isWording(text)) {
            context.report({ message: MESSAGES.child(), node: alternative });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: "ledger-i18n" },
  rules: { "no-literal-wording": noLiteralWording },
};
