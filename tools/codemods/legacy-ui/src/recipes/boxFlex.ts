import ts from "typescript";
import type { Edit } from "../edits.ts";
import { countDeclarations, type ComponentBinding } from "../imports.ts";
import type { JsxElementNode } from "../jsx.ts";
import {
  attributeName,
  attributesOf,
  lineOf,
  literalValue,
  openingOf,
  removalRange,
} from "../jsx.ts";
import { leftInPlaceEntry } from "../reasons.ts";
import type { Recipe, RecipeContext } from "../recipes.ts";
import { isColorProp, isGapProp, resolveToken, rowOf } from "../rows.ts";
import type { LeftInPlaceEntry, LeftInPlaceReason, RowId } from "../types.ts";
import {
  clashesWithSeen,
  nonElementReason,
  objectAttributeText,
  styleAttributeText,
} from "./shared.ts";

const LUMEN = "@ledgerhq/lumen-ui-rnative";
const LUMEN_BOX = "Box";
const LUMEN_BOX_ALIAS = "LumenBox";
const COMPONENTS = ["Box", "Flex"];

// The row of a converted element is the first of these it used.
const ROWS: readonly RowId[] = [
  "layout-passthrough",
  "spacing-scale",
  "offset-scale",
  "radius-scale",
  "rn-passthrough",
];

// styled-components native reads these values as CSS text: a number only stays a number as a literal.
const NUMERIC_LAYOUT_PROPS: ReadonlySet<string> = new Set(["flex", "zIndex", "opacity"]);

const BOX_VIEW_PROPS: ReadonlySet<string> = new Set(["key", "ref", "onTouchEnd"]);

type Analysis = {
  readonly element: JsxElementNode;
  readonly binding: ComponentBinding;
  readonly kept: LeftInPlaceEntry[];
  readonly moved: LeftInPlaceEntry[];
  readonly lx: (readonly [string, string])[];
  readonly styles: (readonly [string, number | string])[];
  readonly lxAttributes: ts.JsxAttribute[];
  readonly styleAttributes: ts.JsxAttribute[];
  readonly rows: Set<RowId>;
};

export const boxFlexRecipe: Recipe = {
  components: COMPONENTS,
  run: convertBoxes,
};

// A `flex` of 0 is `flexGrow: 0, flexShrink: 1, flexBasis: 0` in native-ui and `flex: 0` in React Native.
function numericLayoutText(name: string, attribute: ts.JsxAttribute): string | undefined {
  const value = literalValue(attribute);
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return name === "flex" && value <= 0 ? undefined : String(value);
}

// A responsive value (array or object) is read by styled-system, not by `lx`. Without types, only a
// string literal, or a conditional whose branches are string literals, is known not to be one.
function enumLayoutText(attribute: ts.JsxAttribute, sourceFile: ts.SourceFile): string | undefined {
  const initializer = attribute.initializer;
  if (!initializer) return undefined;
  if (ts.isStringLiteral(initializer)) return JSON.stringify(initializer.text);
  if (!ts.isJsxExpression(initializer) || !initializer.expression) return undefined;
  const expression = initializer.expression;
  if (!isStringValued(expression) || containsJsx(expression)) return undefined;
  return expression.getText(sourceFile);
}

function isStringValued(expression: ts.Expression): boolean {
  const node = unwrapped(expression);
  if (ts.isStringLiteralLike(node)) return true;
  return (
    ts.isConditionalExpression(node) &&
    isStringValued(node.whenTrue) &&
    isStringValued(node.whenFalse)
  );
}

// An edit inside the attribute would overlap the replacement of the whole attribute.
function containsJsx(node: ts.Node): boolean {
  return (
    ts.isJsxElement(node) ||
    ts.isJsxSelfClosingElement(node) ||
    ts.isJsxFragment(node) ||
    ts.forEachChild(node, containsJsx) === true
  );
}

function unwrapped(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isNonNullExpression(current) ||
    ts.isTypeAssertionExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function layoutText(
  name: string,
  attribute: ts.JsxAttribute,
  sourceFile: ts.SourceFile,
): string | undefined {
  return NUMERIC_LAYOUT_PROPS.has(name)
    ? numericLayoutText(name, attribute)
    : enumLayoutText(attribute, sourceFile);
}

function convertBoxes(context: RecipeContext): void {
  const { sourceFile, imports, references, plan } = context;
  const bindings = imports.components.filter(binding => COMPONENTS.includes(binding.component));
  if (bindings.length === 0) return;

  const report = (
    node: ts.Node,
    component: string,
    prop: string,
    reason: LeftInPlaceReason,
  ): LeftInPlaceEntry => leftInPlaceEntry(sourceFile, node, component, prop, reason);

  const analyses: Analysis[] = [];
  for (const binding of bindings) {
    for (const reference of references.get(binding.local) ?? []) {
      if (reference.kind === "element") {
        analyses.push(analyze(reference.element, binding));
      } else {
        const reason = nonElementReason(reference.node);
        context.leftInPlace.push(report(reference.node, binding.component, "*", reason));
      }
    }
  }

  const convertible = analyses.filter(analysis => analysis.kept.length === 0);
  const local =
    convertible.length === 0
      ? undefined
      : plan.bindNamed({
          module: LUMEN,
          imported: LUMEN_BOX,
          locals: [LUMEN_BOX, LUMEN_BOX_ALIAS],
          releasing: releasedLocals(bindings, analyses),
        });

  for (const analysis of analyses) {
    if (analysis.kept.length > 0) {
      context.leftInPlace.push(...analysis.kept);
    } else if (local === undefined) {
      const { element, binding } = analysis;
      context.leftInPlace.push(report(element, binding.component, "*", "name-conflict"));
    } else {
      apply(analysis, local);
    }
  }

  function releasedLocals(
    all: readonly ComponentBinding[],
    results: readonly Analysis[],
  ): ReadonlySet<string> {
    const released = new Set<string>();
    for (const binding of all) {
      const bindingReferences = references.get(binding.local) ?? [];
      const everyReferenceConverts =
        bindingReferences.length > 0 &&
        bindingReferences.every(
          reference =>
            reference.kind === "element" &&
            results.some(
              result => result.element === reference.element && result.kept.length === 0,
            ),
        );
      if (everyReferenceConverts && countDeclarations(sourceFile, binding.local) === 1) {
        released.add(binding.local);
      }
    }
    return released;
  }

  function analyze(element: JsxElementNode, binding: ComponentBinding): Analysis {
    const analysis: Analysis = {
      element,
      binding,
      kept: [],
      moved: [],
      lx: [],
      styles: [],
      lxAttributes: [],
      styleAttributes: [],
      rows: new Set(),
    };
    const component = binding.component;
    const seenKeys = new Set<string>();
    let hasStyle = false;

    const claim = (keys: readonly string[]): boolean => {
      if (keys.some(key => clashesWithSeen(key, seenKeys))) return false;
      for (const key of keys) seenKeys.add(key);
      return true;
    };

    for (const attribute of attributesOf(element)) {
      if (ts.isJsxSpreadAttribute(attribute)) {
        analysis.kept.push(report(attribute, component, "...", "spread"));
        continue;
      }
      const name = attributeName(attribute);
      if (name === "style") {
        hasStyle = true;
        continue;
      }
      if (isColorProp(name)) {
        analysis.kept.push(report(attribute, component, name, "color"));
        continue;
      }
      if (isGapProp(name)) {
        analysis.kept.push(report(attribute, component, name, "gap-unverified"));
        continue;
      }
      if (BOX_VIEW_PROPS.has(name)) {
        analysis.rows.add("rn-passthrough");
        continue;
      }
      const row = rowOf(name, ROWS);
      if (row === "rn-passthrough") {
        analysis.rows.add(row);
        continue;
      }
      if (row === "layout-passthrough") {
        const text = layoutText(name, attribute, sourceFile);
        if (text === undefined || !claim([name])) {
          analysis.kept.push(report(attribute, component, name, "unlisted-prop"));
          continue;
        }
        analysis.rows.add(row);
        analysis.lx.push([name, text]);
        analysis.lxAttributes.push(attribute);
        continue;
      }
      const value = row ? literalValue(attribute) : undefined;
      const resolution = value === undefined ? undefined : resolveToken(name, value);
      if (!row || !resolution) {
        analysis.kept.push(report(attribute, component, name, "unlisted-prop"));
        continue;
      }
      const keys = "lx" in resolution ? resolution.lx : resolution.style;
      if (!claim(keys.map(([key]) => key))) {
        analysis.kept.push(report(attribute, component, name, "unlisted-prop"));
        continue;
      }
      analysis.rows.add(row);
      if ("lx" in resolution) {
        analysis.lx.push(
          ...resolution.lx.map(([key, token]) => [key, JSON.stringify(token)] as const),
        );
        analysis.lxAttributes.push(attribute);
      } else {
        analysis.styles.push(...resolution.style);
        analysis.styleAttributes.push(attribute);
        analysis.moved.push(report(attribute, component, name, resolution.reason));
      }
    }

    for (const attribute of reorderedExpressions(element, analysis)) {
      analysis.kept.push(report(attribute, component, attributeName(attribute), "unlisted-prop"));
    }

    if (hasStyle) {
      for (const attribute of [...analysis.lxAttributes, ...analysis.styleAttributes]) {
        const name = attributeName(attribute);
        analysis.kept.push(report(attribute, component, name, "style-and-system-prop"));
      }
    }
    return analysis;
  }

  function apply(analysis: Analysis, tagName: string): void {
    const { element, binding } = analysis;
    const opening = openingOf(element);
    const edits: Edit[] = [
      { start: opening.tagName.getStart(sourceFile), end: opening.tagName.getEnd(), text: tagName },
    ];
    if (ts.isJsxElement(element)) {
      const closing = element.closingElement.tagName;
      edits.push({ start: closing.getStart(sourceFile), end: closing.getEnd(), text: tagName });
    }
    edits.push(
      ...attributeEdits(analysis.lxAttributes, objectAttributeText("lx", analysis.lx)),
      ...attributeEdits(analysis.styleAttributes, styleAttributeText(analysis.styles)),
    );

    context.edits.push(...edits);
    context.converted.push({ row: firstRow(analysis.rows), line: lineOf(sourceFile, element) });
    context.leftInPlace.push(...analysis.moved);
    plan.markConverted(binding);
  }

  function attributeEdits(attributes: readonly ts.JsxAttribute[], text: string): Edit[] {
    return attributes.map((attribute, index) =>
      index === 0
        ? { start: attribute.getStart(sourceFile), end: attribute.getEnd(), text }
        : { ...removalRange(sourceFile, attribute), text: "" },
    );
  }
}

// `lx` holds every layout value, so an expression moves up to the first converted attribute and
// would be evaluated before the retained props that sit between them.
function reorderedExpressions(element: JsxElementNode, analysis: Analysis): ts.JsxAttribute[] {
  const [first, ...later] = analysis.lxAttributes;
  if (!first) return [];
  const moved = new Set<ts.Node>([...analysis.lxAttributes, ...analysis.styleAttributes]);
  const retained = attributesOf(element).filter(attribute => !moved.has(attribute));
  return later.filter(
    attribute =>
      literalValue(attribute) === undefined &&
      retained.some(
        other =>
          other.getStart() > first.getStart() &&
          other.getStart() < attribute.getStart() &&
          !isSideEffectFree(other),
      ),
  );
}

function isSideEffectFree(attribute: ts.JsxAttributeLike): boolean {
  if (!ts.isJsxAttribute(attribute) || !attribute.initializer) return true;
  const initializer = attribute.initializer;
  if (ts.isStringLiteral(initializer)) return true;
  if (!ts.isJsxExpression(initializer) || !initializer.expression) return true;
  const expression = unwrapped(initializer.expression);
  return (
    literalValue(attribute) !== undefined ||
    ts.isIdentifier(expression) ||
    ts.isArrowFunction(expression) ||
    ts.isFunctionExpression(expression)
  );
}

function firstRow(rows: ReadonlySet<RowId>): RowId {
  return ROWS.find(row => rows.has(row)) ?? "rn-passthrough";
}
