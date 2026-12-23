import * as ts from "typescript/ast";
import type { Edit } from "./edits.ts";
import type { JsxElementNode } from "./jsx.ts";
import { leftInPlaceEntry } from "./reasons.ts";
import { endOfLineComments, wholeLineRange, type Range } from "./lines.ts";
import type { LeftInPlaceEntry } from "./types.ts";

export const NATIVE_UI = "@ledgerhq/native-ui";
export const REANIMATED = "react-native-reanimated";

const DEEP_LAYOUT = /^@ledgerhq\/native-ui\/components\/Layout\/([A-Za-z]+)\/index$/;
const PROPS_NAME = /Props$/;

function isTypeOnly(clause: ts.ImportClause): boolean {
  return clause.phaseModifier === ts.SyntaxKind.TypeKeyword;
}

export type ComponentBinding = {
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
      if (clause.name && !isTypeOnly(clause)) {
        components.push({
          component: deep[1],
          local: clause.name.text,
          declaration: statement,
          element: clause,
        });
      }
      for (const element of named) {
        const imported = (element.propertyName ?? element.name).text;
        if (PROPS_NAME.test(imported) || isTypeOnly(clause) || element.isTypeOnly) {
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
      } else if (!isTypeOnly(clause) && !element.isTypeOnly) {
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
  ts.isPropertySignatureDeclaration,
  ts.isPropertyDeclaration,
  ts.isMethodDeclaration,
  ts.isMethodSignatureDeclaration,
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
    node.forEachChild(visit);
  };
  visit(sourceFile);
  return references;
}

function declarationName(node: ts.Node): ts.Node | undefined {
  if (
    ts.isVariableDeclaration(node) ||
    ts.isParameterDeclaration(node) ||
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

export function countDeclarations(sourceFile: ts.SourceFile, name: string): number {
  let count = 0;
  const visit = (node: ts.Node): void => {
    const declared = declarationName(node);
    if (declared && ts.isIdentifier(declared) && declared.text === name) count++;
    node.forEachChild(visit);
  };
  visit(sourceFile);
  return count;
}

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
      conflicts.push(
        leftInPlaceEntry(sourceFile, reference.element, binding.component, "*", "name-conflict"),
      );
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
      !isTypeOnly(statement.importClause)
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

function namedSpecifier(
  sourceFile: ts.SourceFile,
  module: string,
  imported: string,
): ts.ImportSpecifier | undefined {
  for (const clause of moduleImports(sourceFile, module)) {
    const bindings = clause.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    const found = bindings.elements.find(
      element => !element.isTypeOnly && (element.propertyName ?? element.name).text === imported,
    );
    if (found) return found;
  }
  return undefined;
}

function extendableNamedImports(
  sourceFile: ts.SourceFile,
  module: string,
): ts.NamedImports | undefined {
  for (const clause of moduleImports(sourceFile, module)) {
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamedImports(bindings) && bindings.elements.length > 0) return bindings;
  }
  return undefined;
}

function specifierText(imported: string, local: string): string {
  return imported === local ? imported : `${imported} as ${local}`;
}

type SpecifierEntry = {
  readonly specifier: ts.ImportSpecifier;
  readonly comma: ts.Node | undefined;
};

type NamedImportRequest = {
  readonly module: string;
  readonly imported: string;
  readonly locals: readonly string[];
  readonly releasing?: ReadonlySet<string>;
};

export type ImportPlan = {
  readonly resolveDefault: (module: string, preferredLocal: string) => string | undefined;
  readonly bindDefault: (module: string, preferredLocal: string) => string | undefined;
  readonly resolveNamed: (request: NamedImportRequest) => string | undefined;
  readonly bindNamed: (request: NamedImportRequest) => string | undefined;
  readonly markConverted: (binding: ComponentBinding) => void;
  readonly edits: () => readonly Edit[];
};

function removesWholeClause(clause: ts.ImportClause, dropped: ReadonlySet<ts.Node>): boolean {
  if (clause.name && !dropped.has(clause)) return false;
  const bindings = clause.namedBindings;
  if (!bindings) return true;
  return ts.isNamedImports(bindings) && bindings.elements.every(element => dropped.has(element));
}

function droppedRunRange(
  sourceFile: ts.SourceFile,
  run: readonly SpecifierEntry[],
  previous: SpecifierEntry | undefined,
): Range {
  const text = sourceFile.text;
  const first = run[0];
  const last = run[run.length - 1];
  const start = first.specifier.getStart(sourceFile);
  const end = endOfLineComments(text, last.comma?.end ?? last.specifier.end);

  if (!last.comma && previous?.comma && /^\s*$/.test(text.slice(previous.comma.end, start))) {
    return { start: previous.comma.getStart(sourceFile), end };
  }
  const wholeLine = wholeLineRange(text, start, end);
  if (wholeLine) return wholeLine;
  const spaces = last.comma ? /^[ \t]*/.exec(text.slice(end))![0].length : 0;
  return { start, end: end + spaces };
}

function namedSpecifierEntries(
  bindings: ts.NamedImports,
  sourceFile: ts.SourceFile,
): SpecifierEntry[] {
  const list = bindings
    .getChildren(sourceFile)
    .find(child => child.kind === ts.SyntaxKind.SyntaxList);
  const items = list?.getChildren(sourceFile) ?? [];
  return bindings.elements.map(specifier => {
    const next = items[items.indexOf(specifier) + 1];
    return { specifier, comma: next?.kind === ts.SyntaxKind.CommaToken ? next : undefined };
  });
}

function droppedSpecifierEdits(
  bindings: ts.NamedImports,
  dropped: ReadonlySet<ts.Node>,
  sourceFile: ts.SourceFile,
): Edit[] {
  const entries = namedSpecifierEntries(bindings, sourceFile);
  const edits: Edit[] = [];
  let index = 0;
  while (index < entries.length) {
    if (!dropped.has(entries[index].specifier)) {
      index++;
      continue;
    }
    let last = index;
    while (last + 1 < entries.length && dropped.has(entries[last + 1].specifier)) last++;
    const range = droppedRunRange(sourceFile, entries.slice(index, last + 1), entries[index - 1]);
    edits.push({ ...range, text: "" });
    index = last + 1;
  }
  return edits;
}

function droppedClauseEdits(
  clause: ts.ImportClause,
  dropped: ReadonlySet<ts.Node>,
  sourceFile: ts.SourceFile,
): Edit[] {
  const bindings = clause.namedBindings;
  if (clause.name && dropped.has(clause) && bindings) {
    const head = { start: clause.name.getStart(sourceFile), end: bindings.getStart(sourceFile) };
    const rest = ts.isNamedImports(bindings)
      ? droppedSpecifierEdits(bindings, dropped, sourceFile)
      : [];
    return [{ ...head, text: "" }, ...rest];
  }
  if (!bindings || !ts.isNamedImports(bindings)) return [];
  if (clause.name && bindings.elements.every(element => dropped.has(element))) {
    return [{ start: clause.name.getEnd(), end: bindings.getEnd(), text: "" }];
  }
  return droppedSpecifierEdits(bindings, dropped, sourceFile);
}

export function createImportPlan(
  sourceFile: ts.SourceFile,
  references: ReadonlyMap<string, readonly Reference[]>,
): ImportPlan {
  const converted = new Map<ComponentBinding, number>();
  const requested = new Map<string, string>();
  const requestedNamed = new Map<string, Map<string, string>>();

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

  const resolveNamed = ({ module, imported, locals, releasing }: NamedImportRequest) => {
    const existing = namedSpecifier(sourceFile, module, imported)?.name;
    if (existing) {
      return countDeclarations(sourceFile, existing.text) > 1 ? undefined : existing.text;
    }
    return locals.find(local => {
      const declarations = countDeclarations(sourceFile, local);
      return declarations === 0 || (declarations === 1 && releasing?.has(local) === true);
    });
  };

  const bindNamed = (request: NamedImportRequest): string | undefined => {
    const local = resolveNamed(request);
    if (local !== undefined) {
      const byImported = requestedNamed.get(request.module) ?? new Map<string, string>();
      byImported.set(request.imported, local);
      requestedNamed.set(request.module, byImported);
    }
    return local;
  };

  const edits = (): Edit[] => {
    if (converted.size === 0 && requested.size === 0 && requestedNamed.size === 0) return [];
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
    for (const [module, byImported] of requestedNamed) {
      const missing = [...byImported].filter(
        ([imported]) => !namedSpecifier(sourceFile, module, imported),
      );
      if (missing.length === 0) continue;
      const specifiers = missing.map(([imported, local]) => specifierText(imported, local));
      const existing = extendableNamedImports(sourceFile, module);
      if (existing) {
        const start = existing.elements[0].getStart(sourceFile);
        result.push({ start, end: start, text: `${specifiers.join(", ")}, ` });
      } else {
        newImports.push(`import { ${specifiers.join(", ")} } from "${module}";`);
      }
    }
    const newImport = newImports.length > 0 ? newImports.join("\n") : undefined;

    let placed = false;
    for (const [declaration, dropped] of droppedByDeclaration) {
      const clause = declaration.importClause;
      if (!clause) continue;
      if (!removesWholeClause(clause, dropped)) {
        result.push(...droppedClauseEdits(clause, dropped, sourceFile));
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
    resolveNamed,
    bindNamed,
    markConverted: binding => converted.set(binding, (converted.get(binding) ?? 0) + 1),
    edits,
  };
}
