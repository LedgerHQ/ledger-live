import ts from "typescript";
import type { Edit } from "./edits.ts";
import type { JsxElementNode } from "./jsx.ts";

export const NATIVE_UI = "@ledgerhq/native-ui";
export const REANIMATED = "react-native-reanimated";

const DEEP_LAYOUT = /^@ledgerhq\/native-ui\/components\/Layout\/([A-Za-z]+)\/index$/;
const PROPS_NAME = /Props$/;

export type ComponentBinding = {
  /** The exported name of the component, whatever the local alias. */
  readonly component: string;
  readonly local: string;
  readonly declaration: ts.ImportDeclaration;
  readonly element: ts.ImportSpecifier | ts.ImportClause;
};

export type TypeImport = {
  readonly name: string;
  readonly node: ts.Node;
};

export type NativeUiImports = {
  readonly components: readonly ComponentBinding[];
  readonly typeImports: readonly TypeImport[];
};

/**
 * The native-ui imports the engine recognizes: the barrel (`{ X }`, `{ X as Y }`) and the deep
 * `components/Layout/<X>/index` paths (default import is the component, named imports are props
 * types). A name ending in `Props` is a props type wherever it comes from.
 */
export function collectNativeUiImports(sourceFile: ts.SourceFile): NativeUiImports {
  const components: ComponentBinding[] = [];
  const typeImports: TypeImport[] = [];

  for (const statement of sourceFile.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
      continue;
    }
    const clause = statement.importClause;
    if (!clause) continue;
    const specifier = statement.moduleSpecifier.text;
    const deep = DEEP_LAYOUT.exec(specifier);
    if (specifier !== NATIVE_UI && !deep) continue;

    const named =
      clause.namedBindings && ts.isNamedImports(clause.namedBindings)
        ? clause.namedBindings.elements
        : [];

    if (deep) {
      if (clause.name && !clause.isTypeOnly) {
        components.push({
          component: deep[1],
          local: clause.name.text,
          declaration: statement,
          element: clause,
        });
      }
      for (const element of named) {
        typeImports.push({ name: (element.propertyName ?? element.name).text, node: element });
      }
      continue;
    }

    for (const element of named) {
      const imported = (element.propertyName ?? element.name).text;
      if (PROPS_NAME.test(imported)) {
        typeImports.push({ name: imported, node: element });
      } else if (!clause.isTypeOnly && !element.isTypeOnly) {
        components.push({
          component: imported,
          local: element.name.text,
          declaration: statement,
          element,
        });
      }
    }
  }
  return { components, typeImports };
}

export type Reference =
  | { readonly kind: "element"; readonly element: JsxElementNode }
  | { readonly kind: "other"; readonly node: ts.Identifier };

const NAME_POSITION_PARENTS = [
  ts.isPropertyAssignment,
  ts.isPropertySignature,
  ts.isPropertyDeclaration,
  ts.isMethodDeclaration,
  ts.isMethodSignature,
  ts.isGetAccessorDeclaration,
  ts.isSetAccessorDeclaration,
  ts.isEnumMember,
  ts.isJsxAttribute,
] as const;

function isReferencePosition(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (ts.isJsxOpeningElement(parent) || ts.isJsxClosingElement(parent)) return false;
  if (ts.isJsxSelfClosingElement(parent) && parent.tagName === node) return false;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
  if (ts.isQualifiedName(parent) && parent.right === node) return false;
  return !NAME_POSITION_PARENTS.some(is => is(parent) && parent.name === node);
}

/**
 * Every use of the given local names outside import declarations: one entry per JSX element
 * (opening and closing tag count once), one per other identifier.
 */
export function collectReferences(
  sourceFile: ts.SourceFile,
  locals: ReadonlySet<string>,
): Map<string, Reference[]> {
  const references = new Map<string, Reference[]>();
  const add = (local: string, reference: Reference) => {
    references.set(local, [...(references.get(local) ?? []), reference]);
  };

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isJsxSelfClosingElement(node) && ts.isIdentifier(node.tagName)) {
      if (locals.has(node.tagName.text)) add(node.tagName.text, { kind: "element", element: node });
    } else if (ts.isJsxElement(node) && ts.isIdentifier(node.openingElement.tagName)) {
      const name = node.openingElement.tagName.text;
      if (locals.has(name)) add(name, { kind: "element", element: node });
    } else if (ts.isIdentifier(node) && locals.has(node.text) && isReferencePosition(node)) {
      add(node.text, { kind: "other", node });
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return references;
}

function declarationName(node: ts.Node): ts.Node | undefined {
  if (
    ts.isVariableDeclaration(node) ||
    ts.isParameter(node) ||
    ts.isFunctionDeclaration(node) ||
    ts.isFunctionExpression(node) ||
    ts.isClassDeclaration(node) ||
    ts.isClassExpression(node) ||
    ts.isTypeAliasDeclaration(node) ||
    ts.isInterfaceDeclaration(node) ||
    ts.isEnumDeclaration(node) ||
    ts.isModuleDeclaration(node) ||
    ts.isBindingElement(node) ||
    ts.isImportClause(node) ||
    ts.isImportSpecifier(node) ||
    ts.isNamespaceImport(node) ||
    ts.isImportEqualsDeclaration(node) ||
    ts.isTypeParameterDeclaration(node)
  ) {
    return node.name;
  }
  return undefined;
}

/** How many declarations of `name` the file holds, at any depth. */
export function countDeclarations(sourceFile: ts.SourceFile, name: string): number {
  let count = 0;
  const visit = (node: ts.Node): void => {
    const declared = declarationName(node);
    if (declared && ts.isIdentifier(declared) && declared.text === name) count++;
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return count;
}

function reanimatedDefaultImport(sourceFile: ts.SourceFile): ts.ImportClause | undefined {
  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === REANIMATED &&
      statement.importClause?.name &&
      !statement.importClause.isTypeOnly
    ) {
      return statement.importClause;
    }
  }
  return undefined;
}

function reanimatedNamedImport(sourceFile: ts.SourceFile): ts.ImportClause | undefined {
  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === REANIMATED &&
      statement.importClause &&
      !statement.importClause.name &&
      !statement.importClause.isTypeOnly &&
      statement.importClause.namedBindings &&
      ts.isNamedImports(statement.importClause.namedBindings)
    ) {
      return statement.importClause;
    }
  }
  return undefined;
}

export type ImportPlan = {
  /** The local name of reanimated's default export, or undefined when the file binds it to something else. */
  readonly animatedName: () => string | undefined;
  /** Records that one use of `binding` became a reanimated element. */
  readonly markConverted: (binding: ComponentBinding) => void;
  /** The edits that bring the imports in line with the conversions recorded so far. */
  readonly edits: () => readonly Edit[];
};

function clauseText(
  clause: ts.ImportClause,
  dropped: ReadonlySet<ts.Node>,
  sourceFile: ts.SourceFile,
): string | undefined {
  const keptDefault = clause.name && !dropped.has(clause) ? clause.name.text : undefined;
  const named =
    clause.namedBindings && ts.isNamedImports(clause.namedBindings)
      ? clause.namedBindings.elements.filter(element => !dropped.has(element))
      : [];
  const parts = [
    keptDefault,
    named.length > 0
      ? `{ ${named.map(element => element.getText(sourceFile)).join(", ")} }`
      : undefined,
  ].filter(part => part !== undefined);
  if (parts.length === 0) return undefined;
  return `${clause.isTypeOnly ? "type " : ""}${parts.join(", ")}`;
}

/**
 * Plans the import edits of one file: reuses the existing reanimated default binding, merges the
 * default into an existing named reanimated import or adds one, and drops the native-ui bindings
 * whose every use was converted.
 */
export function createImportPlan(
  sourceFile: ts.SourceFile,
  references: ReadonlyMap<string, readonly Reference[]>,
): ImportPlan {
  const converted = new Map<ComponentBinding, number>();
  const existing = reanimatedDefaultImport(sourceFile);

  const animatedName = (): string | undefined => {
    if (existing?.name) {
      return countDeclarations(sourceFile, existing.name.text) > 1 ? undefined : existing.name.text;
    }
    return countDeclarations(sourceFile, "Animated") > 0 ? undefined : "Animated";
  };

  const edits = (): Edit[] => {
    if (converted.size === 0) return [];
    const result: Edit[] = [];

    const droppedByDeclaration = new Map<ts.ImportDeclaration, Set<ts.Node>>();
    for (const [binding, count] of converted) {
      if (count !== (references.get(binding.local)?.length ?? 0)) continue;
      const dropped = droppedByDeclaration.get(binding.declaration) ?? new Set<ts.Node>();
      dropped.add(binding.element);
      droppedByDeclaration.set(binding.declaration, dropped);
    }

    let newImport: string | undefined;
    const named = existing ? undefined : reanimatedNamedImport(sourceFile);
    if (!existing && named) {
      result.push({
        start: named.getStart(sourceFile),
        end: named.getStart(sourceFile),
        text: "Animated, ",
      });
    } else if (!existing) {
      newImport = `import Animated from "${REANIMATED}";`;
    }

    let placed = false;
    for (const [declaration, dropped] of droppedByDeclaration) {
      const clause = declaration.importClause;
      if (!clause) continue;
      const replacement = clauseText(clause, dropped, sourceFile);
      if (replacement !== undefined) {
        result.push({
          start: clause.getStart(sourceFile),
          end: clause.getEnd(),
          text: replacement,
        });
        continue;
      }
      const start = declaration.getStart(sourceFile);
      const end = declaration.getEnd();
      if (newImport && !placed) {
        result.push({ start, end, text: newImport });
        placed = true;
      } else {
        const newline = /^\r?\n/.exec(sourceFile.text.slice(end))?.[0] ?? "";
        result.push({ start, end: end + newline.length, text: "" });
      }
    }

    if (newImport && !placed) {
      const imports = sourceFile.statements.filter(ts.isImportDeclaration);
      const last = imports.at(-1);
      result.push(
        last
          ? { start: last.getEnd(), end: last.getEnd(), text: `\n${newImport}` }
          : { start: 0, end: 0, text: `${newImport}\n` },
      );
    }
    return result;
  };

  return {
    animatedName,
    markConverted: binding => converted.set(binding, (converted.get(binding) ?? 0) + 1),
    edits,
  };
}
