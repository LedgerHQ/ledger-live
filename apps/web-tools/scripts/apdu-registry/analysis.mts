import { posix } from "node:path";
import ts from "typescript";
import { findProperty } from "./pairs.mts";
import type { Io, VirtualPackage } from "./types.mts";

export type Resolver = (specifier: string, containingFile: string) => string | undefined;

export type AnalysisProgram = {
  program: ts.Program;
  checker: ts.TypeChecker;
  files: readonly string[];
  sourceFile(path: string): ts.SourceFile;
};

export type ParameterRef = { owner: ts.SignatureDeclaration; index: number; property?: string };

export type Evaluated<T> = { values: T[]; complete: boolean; parameters: ParameterRef[] };

export type Bindings = ReadonlyMap<ts.Symbol, ts.Expression>;

export type ObjectSource = { literal: ts.ObjectLiteralExpression; bindings: Bindings };

export type Evaluator = {
  numbers(expression: ts.Expression | undefined, bindings?: Bindings): Evaluated<number>;
  strings(expression: ts.Expression | undefined, bindings?: Bindings): Evaluated<string>;
  propertyKey(name: ts.PropertyName): string | undefined;
  elements(expression: ts.Expression): ts.Expression[] | undefined;
  objectLiteral(expression: ts.Expression): ts.ObjectLiteralExpression | undefined;
  objectSource(expression: ts.Expression, bindings?: Bindings): ObjectSource | undefined;
  bindCall(owner: ts.SignatureDeclaration, call: ts.CallExpression): Map<ts.Symbol, ts.Expression>;
  callSites(owner: ts.SignatureDeclaration): ts.CallExpression[];
  symbolOf(node: ts.Node): ts.Symbol | undefined;
};

type CallTarget = { owner: ts.SignatureDeclaration; returned: ts.Expression };

export type EvaluatorLimits = { depth: number; values: number };

const DEFAULT_LIMITS: EvaluatorLimits = { depth: 20, values: 32 };

const COMPILER_OPTIONS: ts.CompilerOptions = {
  noLib: true,
  noEmit: true,
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  experimentalDecorators: true,
  types: [],
};

const LEGACY_RESOLUTION_OPTIONS: ts.CompilerOptions = {
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  customConditions: ["@ledgerhq/source"],
  allowImportingTsExtensions: true,
  noEmit: true,
};

export function walk(node: ts.Node, visit: (child: ts.Node) => void): void {
  ts.forEachChild(node, child => {
    visit(child);
    walk(child, visit);
  });
}

export function lineOf(node: ts.Node): number {
  const sourceFile = node.getSourceFile();
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

export function unwrapExpression(expression: ts.Expression): ts.Expression {
  let current = expression;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isTypeAssertionExpression(current) ||
    ts.isNonNullExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function toResolution(path: string | undefined): ts.ResolvedModuleWithFailedLookupLocations {
  if (path === undefined) return { resolvedModule: undefined };
  return {
    resolvedModule: {
      resolvedFileName: path,
      extension: path.endsWith(".tsx") ? ts.Extension.Tsx : ts.Extension.Ts,
      isExternalLibraryImport: false,
    },
  };
}

export function createAnalysisHost(
  files: ReadonlyMap<string, string>,
  resolve: Resolver,
): ts.CompilerHost {
  return {
    getSourceFile: (fileName, languageVersion) => {
      const text = files.get(fileName);
      return text === undefined
        ? undefined
        : ts.createSourceFile(fileName, text, languageVersion, true);
    },
    getDefaultLibFileName: () => "/lib.d.ts",
    writeFile: () => undefined,
    getCurrentDirectory: () => "/",
    getCanonicalFileName: fileName => fileName,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: fileName => files.has(fileName),
    readFile: fileName => files.get(fileName),
    resolveModuleNameLiterals: (literals, containingFile) =>
      literals.map(literal => toResolution(resolve(literal.text, containingFile))),
  };
}

export function createAnalysisProgram(
  files: ReadonlyMap<string, string>,
  resolve: Resolver,
): AnalysisProgram {
  const program = ts.createProgram({
    rootNames: [...files.keys()],
    options: COMPILER_OPTIONS,
    host: createAnalysisHost(files, resolve),
  });
  return {
    program,
    checker: program.getTypeChecker(),
    files: [...files.keys()],
    sourceFile: path => program.getSourceFile(path) as ts.SourceFile,
  };
}

function findCandidate(files: ReadonlySet<string> | ReadonlyMap<string, string>, base: string) {
  const stem = base.replace(/\.[cm]?js$/, "");
  return [`${stem}.ts`, `${stem}.tsx`, `${stem}/index.ts`, `${stem}/index.tsx`, stem].find(
    candidate => files.has(candidate),
  );
}

function packageRootOf(virtualPath: string): string {
  const [, scope, name] = virtualPath.split("/");
  return scope.startsWith("@") ? `/${scope}/${name}` : `/${scope}`;
}

export function createKitResolver(packages: readonly VirtualPackage[]): Resolver {
  const files = new Set(packages.flatMap(pkg => [...pkg.files.keys()]));
  const longestFirst = [...packages].sort((a, b) => b.name.length - a.name.length);
  return (specifier, containingFile) => {
    if (specifier.startsWith(".")) {
      return findCandidate(files, posix.resolve(posix.dirname(containingFile), specifier));
    }
    const loaded = longestFirst.find(
      pkg => specifier === pkg.name || specifier.startsWith(`${pkg.name}/`),
    );
    if (loaded !== undefined) {
      if (specifier === loaded.name) return loaded.entry;
      return findCandidate(
        files,
        posix.join(loaded.root, "src", specifier.slice(loaded.name.length + 1)),
      );
    }
    const alias = /^@([^/]+)\/(.+)$/.exec(specifier);
    if (alias === null) return undefined;
    const packageRoot = packageRootOf(containingFile);
    const [, segment, rest] = alias;
    const base =
      segment === "root"
        ? posix.join(packageRoot, rest)
        : posix.join(packageRoot, "src", segment, rest);
    return findCandidate(files, base);
  };
}

export function createLegacyResolver(io: Io, files: ReadonlyMap<string, string>): Resolver {
  const host: ts.ModuleResolutionHost = {
    fileExists: path => io.exists(path) && !io.isDirectory(path),
    readFile: io.readText,
    directoryExists: io.isDirectory,
    realpath: io.realpath,
  };
  return (specifier, containingFile) => {
    if (specifier.startsWith(".")) {
      return findCandidate(files, posix.resolve(posix.dirname(containingFile), specifier));
    }
    const resolved = ts.resolveModuleName(
      specifier,
      containingFile,
      LEGACY_RESOLUTION_OPTIONS,
      host,
    ).resolvedModule?.resolvedFileName;
    return resolved !== undefined && files.has(resolved) ? resolved : undefined;
  };
}

type Value = number | string;

type ArithmeticOperator = (left: number, right: number) => number;

const ARITHMETIC = new Map<ts.SyntaxKind, ArithmeticOperator>([
  [ts.SyntaxKind.BarToken, (left, right) => left | right],
  [ts.SyntaxKind.AmpersandToken, (left, right) => left & right],
  [ts.SyntaxKind.PlusToken, (left, right) => left + right],
  [ts.SyntaxKind.MinusToken, (left, right) => left - right],
  [ts.SyntaxKind.AsteriskToken, (left, right) => left * right],
  [ts.SyntaxKind.LessThanLessThanToken, (left, right) => left << right],
  [ts.SyntaxKind.GreaterThanGreaterThanToken, (left, right) => left >> right],
  [ts.SyntaxKind.GreaterThanGreaterThanGreaterThanToken, (left, right) => left >>> right],
]);

const UNION_OPERATORS = new Set([ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken]);

const UNRESOLVED: Evaluated<never> = { values: [], complete: false, parameters: [] };

const NO_BINDINGS: Bindings = new Map();

function known(values: Value[]): Evaluated<Value> {
  return { values, complete: true, parameters: [] };
}

function ofType<T extends Value>(
  evaluated: Evaluated<Value>,
  accept: (value: Value) => value is T,
): Evaluated<T> {
  const values = evaluated.values.filter(accept);
  return {
    values,
    complete: evaluated.complete && values.length === evaluated.values.length,
    parameters: evaluated.parameters,
  };
}

const isNumber = (value: Value): value is number => typeof value === "number";
const isString = (value: Value): value is string => typeof value === "string";

export function returnedExpression(declaration: ts.Node | undefined): ts.Expression | undefined {
  const body = (declaration as { body?: ts.Node } | undefined)?.body;
  if (body === undefined || !ts.isBlock(body)) return body as ts.Expression | undefined;
  const returns: ts.ReturnStatement[] = [];
  walk(body, node => {
    if (ts.isReturnStatement(node) && ts.findAncestor(node, ts.isFunctionLike) === declaration) {
      returns.push(node);
    }
  });
  return returns.length === 1 ? returns[0].expression : undefined;
}

function enclosingContainer(node: ts.Node): ts.Node {
  return ts.findAncestor(
    node.parent,
    ancestor => ts.isFunctionLike(ancestor) || ts.isSourceFile(ancestor),
  ) as ts.Node;
}

export function createEvaluator(
  analysis: AnalysisProgram,
  limits: EvaluatorLimits = DEFAULT_LIMITS,
): Evaluator {
  const { checker } = analysis;
  let callIndex: Map<ts.Node, ts.CallExpression[]> | undefined;

  function capped(evaluated: Evaluated<Value>): Evaluated<Value> {
    if (evaluated.values.length <= limits.values) return evaluated;
    return { ...evaluated, values: evaluated.values.slice(0, limits.values), complete: false };
  }

  function union(parts: Evaluated<Value>[]): Evaluated<Value> {
    return capped({
      values: [...new Set(parts.flatMap(part => part.values))],
      complete: parts.every(part => part.complete),
      parameters: parts.flatMap(part => part.parameters),
    });
  }

  function symbolOf(node: ts.Node): ts.Symbol | undefined {
    const symbol = checker.getSymbolAtLocation(node);
    if (symbol === undefined || (symbol.flags & ts.SymbolFlags.Alias) === 0) return symbol;
    return checker.getAliasedSymbol(symbol);
  }

  function referenceLocation(expression: ts.Expression): ts.Node | undefined {
    if (ts.isIdentifier(expression)) return expression;
    if (ts.isPropertyAccessExpression(expression)) return expression.name;
    if (
      ts.isElementAccessExpression(expression) &&
      ts.isStringLiteralLike(expression.argumentExpression)
    ) {
      return expression.argumentExpression;
    }
    return undefined;
  }

  function assignmentsTo(symbol: ts.Symbol, declaration: ts.Node): ts.Expression[] {
    const found: ts.Expression[] = [];
    walk(enclosingContainer(declaration), node => {
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        ts.isIdentifier(node.left) &&
        checker.getSymbolAtLocation(node.left) === symbol
      ) {
        found.push(node.right);
      }
    });
    return found;
  }

  function parameterRef(parameter: ts.ParameterDeclaration, property?: string): Evaluated<Value> {
    const owner = parameter.parent;
    return {
      values: [],
      complete: false,
      parameters: [{ owner, index: owner.parameters.indexOf(parameter), property }],
    };
  }

  function evaluate(
    node: ts.Expression,
    bindings: Bindings,
    depth: number,
    visiting: ReadonlySet<ts.Node>,
  ): Evaluated<Value> {
    if (depth > limits.depth) return UNRESOLVED;
    const next = (child: ts.Expression) => evaluate(child, bindings, depth + 1, visiting);
    const expression = unwrapExpression(node);
    if (ts.isNumericLiteral(expression)) return known([Number(expression.text)]);
    if (ts.isStringLiteralLike(expression)) return known([expression.text]);
    if (ts.isConditionalExpression(expression)) {
      return union([next(expression.whenTrue), next(expression.whenFalse)]);
    }
    if (ts.isBinaryExpression(expression)) return binary(expression, next);
    if (
      ts.isPrefixUnaryExpression(expression) &&
      expression.operator === ts.SyntaxKind.MinusToken
    ) {
      const operand = ofType(next(expression.operand), isNumber);
      return { ...operand, values: operand.values.map(value => -value) };
    }
    if (ts.isArrayLiteralExpression(expression)) return union(expression.elements.map(next));
    if (ts.isNewExpression(expression) && expression.expression.getText() === "Set") {
      const [first] = expression.arguments ?? [];
      return first === undefined ? known([]) : next(first);
    }
    if (ts.isCallExpression(expression)) return called(expression, bindings, depth, visiting);
    const location = referenceLocation(expression);
    if (location === undefined) return UNRESOLVED;
    const symbol = symbolOf(location);
    return symbol === undefined ? UNRESOLVED : resolveSymbol(symbol, bindings, depth, visiting);
  }

  function resolveSymbol(
    symbol: ts.Symbol,
    bindings: Bindings,
    depth: number,
    visiting: ReadonlySet<ts.Node>,
  ): Evaluated<Value> {
    const bound = bindings.get(symbol);
    if (bound !== undefined) return evaluate(bound, bindings, depth + 1, visiting);
    return declared(symbol, bindings, depth, visiting);
  }

  function callTarget(call: ts.CallExpression): CallTarget | undefined {
    const owner = checker.getResolvedSignature(call)?.declaration;
    const returned = returnedExpression(owner);
    return returned === undefined
      ? undefined
      : { owner: owner as ts.SignatureDeclaration, returned };
  }

  function bindCall(
    owner: ts.SignatureDeclaration,
    call: ts.CallExpression,
  ): Map<ts.Symbol, ts.Expression> {
    const bound = new Map<ts.Symbol, ts.Expression>();
    const bind = (name: ts.Node, value: ts.Expression | undefined) => {
      const symbol = symbolOf(name);
      if (symbol !== undefined && value !== undefined) bound.set(symbol, value);
    };
    owner.parameters.forEach((parameter, index) => {
      const argument = call.arguments[index];
      if (!ts.isObjectBindingPattern(parameter.name)) {
        bind(parameter.name, argument);
        return;
      }
      const literal = argument === undefined ? undefined : self.objectLiteral(argument);
      for (const element of parameter.name.elements) {
        const key = (element.propertyName ?? element.name).getText();
        bind(element.name, literal === undefined ? undefined : findProperty(self, literal, key));
      }
    });
    return bound;
  }

  function called(
    call: ts.CallExpression,
    bindings: Bindings,
    depth: number,
    visiting: ReadonlySet<ts.Node>,
  ): Evaluated<Value> {
    const target = callTarget(call);
    if (target === undefined || visiting.has(target.owner)) return UNRESOLVED;
    const merged = new Map([...bindings, ...bindCall(target.owner, call)]);
    return evaluate(target.returned, merged, depth + 1, new Set(visiting).add(target.owner));
  }

  function objectSource(
    expression: ts.Expression,
    bindings: Bindings = NO_BINDINGS,
    depth = 0,
  ): ObjectSource | undefined {
    const node = unwrapExpression(expression);
    if (ts.isObjectLiteralExpression(node)) return { literal: node, bindings };
    if (depth >= limits.depth) return undefined;
    const target = ts.isCallExpression(node) ? callTarget(node) : undefined;
    if (target !== undefined) {
      const merged = new Map([...bindings, ...bindCall(target.owner, node as ts.CallExpression)]);
      return objectSource(target.returned, merged, depth + 1);
    }
    const initializer = initializerOf(node);
    return initializer === undefined ? undefined : objectSource(initializer, bindings, depth + 1);
  }

  function binary(
    expression: ts.BinaryExpression,
    next: (child: ts.Expression) => Evaluated<Value>,
  ): Evaluated<Value> {
    const operator = expression.operatorToken.kind;
    if (UNION_OPERATORS.has(operator))
      return union([next(expression.left), next(expression.right)]);
    const apply = ARITHMETIC.get(operator);
    if (apply === undefined) return UNRESOLVED;
    const left = ofType(next(expression.left), isNumber);
    const right = ofType(next(expression.right), isNumber);
    return capped({
      values: [...new Set(left.values.flatMap(a => right.values.map(b => apply(a, b))))],
      complete: left.complete && right.complete,
      parameters: [...left.parameters, ...right.parameters],
    });
  }

  function declared(
    symbol: ts.Symbol,
    bindings: Bindings,
    depth: number,
    visiting: ReadonlySet<ts.Node>,
  ): Evaluated<Value> {
    const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (declaration === undefined || visiting.has(declaration)) return UNRESOLVED;
    const inner = new Set(visiting).add(declaration);
    const next = (child: ts.Expression) => evaluate(child, bindings, depth + 1, inner);
    if (ts.isEnumMember(declaration)) {
      const value = checker.getConstantValue(declaration);
      return value === undefined ? UNRESOLVED : known([value]);
    }
    if (ts.isVariableDeclaration(declaration)) {
      const parts = [
        declaration.initializer === undefined ? UNRESOLVED : next(declaration.initializer),
      ];
      if ((ts.getCombinedNodeFlags(declaration) & ts.NodeFlags.Const) === 0) {
        parts.push(...assignmentsTo(symbol, declaration).map(next));
      }
      return union(parts);
    }
    if (ts.isPropertyAssignment(declaration)) return next(declaration.initializer);
    if (ts.isPropertyDeclaration(declaration)) {
      return declaration.initializer === undefined ? UNRESOLVED : next(declaration.initializer);
    }
    if (ts.isShorthandPropertyAssignment(declaration)) {
      const value = checker.getShorthandAssignmentValueSymbol(declaration);
      return value === undefined ? UNRESOLVED : resolveSymbol(value, bindings, depth + 1, inner);
    }
    if (ts.isParameter(declaration)) return parameterRef(declaration);
    if (ts.isBindingElement(declaration) && ts.isParameter(declaration.parent.parent)) {
      const key = declaration.propertyName ?? declaration.name;
      return parameterRef(declaration.parent.parent, key.getText());
    }
    return UNRESOLVED;
  }

  function initializerOf(expression: ts.Expression): ts.Expression | undefined {
    const location = referenceLocation(expression);
    const symbol = location === undefined ? undefined : symbolOf(location);
    const declaration = symbol?.valueDeclaration;
    if (
      declaration !== undefined &&
      (ts.isVariableDeclaration(declaration) ||
        ts.isPropertyAssignment(declaration) ||
        ts.isPropertyDeclaration(declaration))
    ) {
      return declaration.initializer;
    }
    return undefined;
  }

  function follow<T>(
    expression: ts.Expression,
    accept: (node: ts.Expression) => T | undefined,
    depth = 0,
  ): T | undefined {
    const unwrapped = unwrapExpression(expression);
    const accepted = accept(unwrapped);
    if (accepted !== undefined || depth >= limits.depth) return accepted;
    const initializer = initializerOf(unwrapped);
    return initializer === undefined ? undefined : follow(initializer, accept, depth + 1);
  }

  function buildCallIndex(): Map<ts.Node, ts.CallExpression[]> {
    const index = new Map<ts.Node, ts.CallExpression[]>();
    for (const file of analysis.files) {
      walk(analysis.sourceFile(file), node => {
        if (!ts.isCallExpression(node)) return;
        const declaration = checker.getResolvedSignature(node)?.declaration;
        if (declaration === undefined) return;
        index.set(declaration, [...(index.get(declaration) ?? []), node]);
      });
    }
    return index;
  }

  function elements(expression: ts.Expression): ts.Expression[] | undefined {
    return follow(expression, node =>
      ts.isArrayLiteralExpression(node)
        ? node.elements.flatMap(element =>
            ts.isSpreadElement(element) ? (elements(element.expression) ?? [element]) : [element],
          )
        : undefined,
    );
  }

  const self: Evaluator = {
    numbers: (expression, bindings = NO_BINDINGS) =>
      expression === undefined
        ? UNRESOLVED
        : ofType(evaluate(expression, bindings, 0, new Set()), isNumber),
    strings: (expression, bindings = NO_BINDINGS) =>
      expression === undefined
        ? UNRESOLVED
        : ofType(evaluate(expression, bindings, 0, new Set()), isString),
    propertyKey: name => {
      if (ts.isComputedPropertyName(name)) {
        const keys = ofType(evaluate(name.expression, NO_BINDINGS, 0, new Set()), isString);
        return keys.complete && keys.values.length === 1 ? keys.values[0] : undefined;
      }
      return ts.isPrivateIdentifier(name) ? undefined : name.text;
    },
    elements,
    objectLiteral: expression => objectSource(expression)?.literal,
    objectSource,
    bindCall,
    callSites: owner => {
      callIndex = callIndex ?? buildCallIndex();
      return callIndex.get(owner) ?? [];
    },
    symbolOf,
  };
  return self;
}
