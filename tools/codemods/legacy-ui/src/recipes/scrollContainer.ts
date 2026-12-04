import ts from "typescript";
import type { Edit } from "../edits.ts";
import type { ComponentBinding } from "../imports.ts";
import type { JsxElementNode } from "../jsx.ts";
import {
  attributeName,
  attributesOf,
  lineOf,
  literalValue,
  openingOf,
  removalRange,
} from "../jsx.ts";
import type { Recipe, RecipeContext } from "../recipes.ts";
import { isColorProp, isSpaceProp, resolveSpace, rowOf } from "../rows.ts";
import { REANIMATED } from "../imports.ts";
import type { LeftInPlaceEntry, LeftInPlaceReason, RowId } from "../types.ts";

const COMPONENT = "ScrollContainer";
const ROWS: readonly RowId[] = ["scroll-container", "rn-passthrough"];

// Components of the same family that this recipe never converts, with the reason.
const KEPT_COMPONENTS: Readonly<Record<string, LeftInPlaceReason>> = {
  ScrollListContainer: "children-as-items",
};

type StyleEntry = readonly [string, number | string];

function styleText(entries: readonly StyleEntry[]): string {
  const body = entries.map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join(", ");
  return `style={{ ${body} }}`;
}

// A shorthand (margin, padding) written after one of its sides (marginTop, paddingLeft) overrides it
// in styled-components but loses to it in a React Native style object, so the two orders differ.
function clashesWithSeen(key: string, seen: ReadonlySet<string>): boolean {
  if (seen.has(key)) return true;
  if (key !== "margin" && key !== "padding") return false;
  return [...seen].some(seenKey => seenKey.startsWith(key));
}

function isStyledCall(identifier: ts.Identifier): boolean {
  const parent = identifier.parent;
  return (
    ts.isCallExpression(parent) &&
    parent.arguments.some(argument => argument === identifier) &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === "styled"
  );
}

/**
 * ScrollContainer is a styled Animated.ScrollView that only applies the styled-system space props,
 * so it becomes Animated.ScrollView with those props moved to `style`.
 */
export const scrollContainerRecipe: Recipe = {
  components: [COMPONENT, ...Object.keys(KEPT_COMPONENTS)],
  run: convertScrollContainers,
};

function convertScrollContainers(context: RecipeContext): void {
  const { sourceFile, imports, references, plan } = context;
  const bindings = imports.components.filter(binding => binding.component === COMPONENT);
  const keptBindings = imports.components.filter(binding =>
    Object.hasOwn(KEPT_COMPONENTS, binding.component),
  );
  if (bindings.length === 0 && keptBindings.length === 0) return;

  const report = (
    node: ts.Node,
    component: string,
    prop: string,
    reason: LeftInPlaceReason,
    action: LeftInPlaceEntry["action"] = "kept",
  ): LeftInPlaceEntry => ({ component, prop, line: lineOf(sourceFile, node), reason, action });

  for (const binding of keptBindings) {
    for (const reference of references.get(binding.local) ?? []) {
      if (reference.kind === "element") {
        const reason = KEPT_COMPONENTS[binding.component];
        context.leftInPlace.push(report(reference.element, binding.component, "*", reason));
      } else {
        const reason = isStyledCall(reference.node) ? "styled-wrapper" : "non-jsx-reference";
        context.leftInPlace.push(report(reference.node, binding.component, "*", reason));
      }
    }
  }

  for (const binding of bindings) {
    for (const reference of references.get(binding.local) ?? []) {
      if (reference.kind === "element") {
        convertElement(reference.element, binding);
      } else {
        const reason = isStyledCall(reference.node) ? "styled-wrapper" : "non-jsx-reference";
        context.leftInPlace.push(report(reference.node, COMPONENT, "*", reason));
      }
    }
  }

  function convertElement(element: JsxElementNode, binding: ComponentBinding): void {
    const kept: LeftInPlaceEntry[] = [];
    const moved: LeftInPlaceEntry[] = [];
    const styles: StyleEntry[] = [];
    const spaceAttributes: ts.JsxAttribute[] = [];
    const seenStyleKeys = new Set<string>();
    let hasStyle = false;

    for (const attribute of attributesOf(element)) {
      if (ts.isJsxSpreadAttribute(attribute)) {
        kept.push(report(attribute, COMPONENT, "...", "spread"));
        continue;
      }
      const name = attributeName(attribute);
      if (isSpaceProp(name)) {
        const value = literalValue(attribute);
        const resolution = value === undefined ? undefined : resolveSpace(name, value);
        const clashes = resolution?.styles.some(([key]) => clashesWithSeen(key, seenStyleKeys));
        if (!resolution || clashes) {
          kept.push(report(attribute, COMPONENT, name, "unlisted-prop"));
          continue;
        }
        for (const [key] of resolution.styles) seenStyleKeys.add(key);
        styles.push(...resolution.styles);
        spaceAttributes.push(attribute);
        if (resolution.reason) {
          moved.push(report(attribute, COMPONENT, name, resolution.reason, "moved-to-style"));
        }
      } else if (isColorProp(name)) {
        kept.push(report(attribute, COMPONENT, name, "color"));
      } else if (name === "style") {
        hasStyle = true;
      } else if (!rowOf(name, ROWS)) {
        kept.push(report(attribute, COMPONENT, name, "unlisted-prop"));
      }
    }

    if (hasStyle) {
      for (const attribute of spaceAttributes) {
        kept.push(report(attribute, COMPONENT, attributeName(attribute), "style-and-system-prop"));
      }
    }

    const animated = plan.resolveDefault(REANIMATED, "Animated");
    if (kept.length === 0 && animated === undefined) {
      kept.push(report(element, COMPONENT, "*", "name-conflict"));
    }
    if (kept.length > 0 || animated === undefined) {
      context.leftInPlace.push(...kept);
      return;
    }

    const tag = `${animated}.ScrollView`;
    const edits: Edit[] = [];
    const opening = openingOf(element);
    edits.push({
      start: opening.tagName.getStart(sourceFile),
      end: opening.tagName.getEnd(),
      text: tag,
    });
    if (ts.isJsxElement(element)) {
      const closing = element.closingElement.tagName;
      edits.push({ start: closing.getStart(sourceFile), end: closing.getEnd(), text: tag });
    }
    spaceAttributes.forEach((attribute, index) => {
      if (index === 0) {
        edits.push({
          start: attribute.getStart(sourceFile),
          end: attribute.getEnd(),
          text: styleText(styles),
        });
      } else {
        edits.push({ ...removalRange(sourceFile, attribute), text: "" });
      }
    });

    context.edits.push(...edits);
    context.converted.push({ row: "scroll-container", line: lineOf(sourceFile, element) });
    context.leftInPlace.push(...moved);
    plan.bindDefault(REANIMATED, "Animated");
    plan.markConverted(binding);
  }
}
