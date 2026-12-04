import ts from "typescript";
import type { Edit } from "./edits.ts";
import { lineOf, type JsxElementNode } from "./jsx.ts";
import type { LeftInPlaceEntry } from "./types.ts";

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
 * `components/Layout/<X>/index` paths (the default import is the component `<X>`). A name ending in
 * `Props`, or imported with `type`, is a props type wherever it comes from; any other named import
 * is a component.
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
        const imported = (element.propertyName ?? element.name).text;
        if (PROPS_NAME.test(imported) || clause.isTypeOnly || element.isTypeOnly) {
          typeImports.push({ name: imported, node: element });
        } else {
          components.push({
            component: imported,
            local: element.name.text,
            declaration: statement,
            element,
          });
        }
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
  if (declarationName(parent) === node) return false;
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

/**
 * Takes the JSX elements of a handled native-ui binding out of `references` when another declaration
 * of its local name exists in the file: references are matched on the identifier text, so such an
 * element may belong to the inner declaration. Each one comes back as a `name-conflict` entry.
 */
export function excludeShadowedElements(
  sourceFile: ts.SourceFile,
  imports: NativeUiImports,
  references: ReadonlyMap<string, readonly Reference[]>,
  handledComponents: ReadonlySet<string>,
): { references: Map<string, readonly Reference[]>; conflicts: LeftInPlaceEntry[] } {
  const remaining = new Map(references);
  const conflicts: LeftInPlaceEntry[] = [];
  for (const binding of imports.components) {
    if (!handledComponents.has(binding.component)) continue;
    if (countDeclarations(sourceFile, binding.local) <= 1) continue;
    const bindingReferences = remaining.get(binding.local) ?? [];
    for (const reference of bindingReferences) {
      if (reference.kind !== "element") continue;
      conflicts.push({
        component: binding.component,
        prop: "*",
        line: lineOf(sourceFile, reference.element),
        reason: "name-conflict",
        action: "kept",
      });
    }
    remaining.set(
      binding.local,
      bindingReferences.filter(reference => reference.kind !== "element"),
    );
  }
  return { references: remaining, conflicts };
}

function moduleImports(sourceFile: ts.SourceFile, module: string): ts.ImportClause[] {
  const clauses: ts.ImportClause[] = [];
  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) &&
      ts.isStringLiteral(statement.moduleSpecifier) &&
      statement.moduleSpecifier.text === module &&
      statement.importClause &&
      !statement.importClause.isTypeOnly
    ) {
      clauses.push(statement.importClause);
    }
  }
  return clauses;
}

function defaultImport(sourceFile: ts.SourceFile, module: string): ts.ImportClause | undefined {
  return moduleImports(sourceFile, module).find(clause => clause.name);
}

function namedOnlyImport(sourceFile: ts.SourceFile, module: string): ts.ImportClause | undefined {
  return moduleImports(sourceFile, module).find(
    clause => !clause.name && clause.namedBindings && ts.isNamedImports(clause.namedBindings),
  );
}

export type ImportPlan = {
  /**
   * The local name the file can bind the default export of `module` to, or undefined when
   * `preferredLocal` is taken by something else. Reuses the file's own default import of `module`.
   */
  readonly resolveDefault: (module: string, preferredLocal: string) => string | undefined;
  /** Like `resolveDefault`, and records that the file needs that default import. */
  readonly bindDefault: (module: string, preferredLocal: string) => string | undefined;
  /** Records that one use of `binding` was converted away from native-ui. */
  readonly markConverted: (binding: ComponentBinding) => void;
  /** The edits that bring the imports in line with what was recorded so far. */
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
 * Plans the import edits of one file. A recipe asks for the default imports it needs with
 * `bindDefault`: an existing binding is reused, the default is merged into an existing named import
 * of the module or a new import is added. Native-ui bindings whose every use was converted are dropped.
 */
export function createImportPlan(
  sourceFile: ts.SourceFile,
  references: ReadonlyMap<string, readonly Reference[]>,
): ImportPlan {
  const converted = new Map<ComponentBinding, number>();
  const requested = new Map<string, string>();

  const resolveDefault = (module: string, preferredLocal: string): string | undefined => {
    const existing = defaultImport(sourceFile, module)?.name;
    if (existing) {
      return countDeclarations(sourceFile, existing.text) > 1 ? undefined : existing.text;
    }
    return countDeclarations(sourceFile, preferredLocal) > 0 ? undefined : preferredLocal;
  };

  const bindDefault = (module: string, preferredLocal: string): string | undefined => {
    const local = resolveDefault(module, preferredLocal);
    if (local !== undefined) requested.set(module, local);
    return local;
  };

  const edits = (): Edit[] => {
    if (converted.size === 0 && requested.size === 0) return [];
    const result: Edit[] = [];

    const droppedByDeclaration = new Map<ts.ImportDeclaration, Set<ts.Node>>();
    for (const [binding, count] of converted) {
      if (count !== (references.get(binding.local)?.length ?? 0)) continue;
      const dropped = droppedByDeclaration.get(binding.declaration) ?? new Set<ts.Node>();
      dropped.add(binding.element);
      droppedByDeclaration.set(binding.declaration, dropped);
    }

    const newImports: string[] = [];
    for (const [module, local] of requested) {
      if (defaultImport(sourceFile, module)) continue;
      const named = namedOnlyImport(sourceFile, module);
      if (named) {
        result.push({
          start: named.getStart(sourceFile),
          end: named.getStart(sourceFile),
          text: `${local}, `,
        });
      } else {
        newImports.push(`import ${local} from "${module}";`);
      }
    }
    const newImport = newImports.length > 0 ? newImports.join("\n") : undefined;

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
    resolveDefault,
    bindDefault,
    markConverted: binding => converted.set(binding, (converted.get(binding) ?? 0) + 1),
    edits,
  };
}
