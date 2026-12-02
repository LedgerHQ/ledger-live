import { posix } from "node:path";
import ts from "typescript";
import {
  createAnalysisProgram,
  createEvaluator,
  createKitResolver,
  createLegacyResolver,
  lineOf,
  unwrapExpression,
  walk,
} from "./analysis.mts";
import type { AnalysisProgram, Bindings, Evaluated, Evaluator } from "./analysis.mts";
import { HW_APP_DEVICE_APPS, LEGACY_OS_SOURCES, LEGACY_PACKAGES_DIR } from "./legacyApps.mts";
import { loadPackageSources, readSourceTree } from "./packageSources.mts";
import { buildPairs, findProperty, hasHeader, hex, pairsFromLiteral, toBytes } from "./pairs.mts";
import type { LiteralPairs } from "./pairs.mts";
import { compareText } from "./ordering.mts";
import type {
  DeviceApps,
  Finding,
  InstalledLegacyOrigin,
  InstalledPackage,
  Io,
  LegacyOrigin,
  LegacySend,
  Pair,
  VirtualPackage,
} from "./types.mts";
import { compareVersions, readManifest, resolveFrom } from "./workspace.mts";

export type SiteCount = { sites: number; resolved: number };

export type Inheritance = { origin: string; from: string };

export type LegacyExtraction = {
  sends: LegacySend[];
  inherits: Inheritance[];
  statusMessages: Record<string, Record<string, string>>;
  findings: Finding[];
  siteCounts: Record<string, SiteCount>;
  extraOrigins: LegacyOrigin[];
};

export type LegacyExtractionInput = {
  io: Io;
  root: string;
  origins: readonly LegacyOrigin[];
  installedHwOrigins: readonly InstalledLegacyOrigin[];
};

export type LegacyOrigins = {
  origins: LegacyOrigin[];
  installedHwOrigins: InstalledLegacyOrigin[];
  staleMappings: string[];
};

type OriginExtraction = {
  sends: LegacySend[];
  findings: Finding[];
  statusMessages: Record<string, string>;
  count: SiteCount;
};

type Site = {
  node: ts.CallExpression;
  args: (ts.Expression | undefined)[];
  triggersDisconnection: boolean;
};

type Leaf = { at: ts.Node; pairs: Pair[]; masked: number[]; owner?: ts.SignatureDeclaration };

type ExtractionContext = {
  analysis: AnalysisProgram;
  evaluator: Evaluator;
  display: (path: string) => string;
};

const TRANSPORT_RECEIVER = /transport/i;
const HW_PACKAGE = /^@ledgerhq\/(hw-[a-z0-9-]+)$/;
const MAX_EXPANSION_DEPTH = 3;
const HW_TRANSPORT = "@ledgerhq/hw-transport";

export function humanise(name: string): string {
  const text = name
    .replace(/^SW_/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[_\s]+/)
    .filter(word => word.length > 0)
    .map(word => word.toLowerCase())
    .join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isStatusWord(value: number): boolean {
  return (value >= 0x5000 && value <= 0x6fff) || (value >= 0x9001 && value <= 0x9fff);
}

function singleNumber(evaluated: Evaluated<number>): number | undefined {
  return evaluated.complete && evaluated.values.length === 1 ? evaluated.values[0] : undefined;
}

export function labelOf(node: ts.Node): string {
  for (let current = node.parent; !ts.isSourceFile(current); current = current.parent) {
    if ((ts.isMethodDeclaration(current) || ts.isFunctionDeclaration(current)) && current.name) {
      return current.name.getText().replace(/^#/, "");
    }
    const holder = current.parent;
    if (
      (ts.isArrowFunction(current) || ts.isFunctionExpression(current)) &&
      (ts.isVariableDeclaration(holder) ||
        ts.isPropertyAssignment(holder) ||
        ts.isPropertyDeclaration(holder))
    ) {
      return holder.name.getText().replace(/^#/, "");
    }
  }
  return posix.basename(node.getSourceFile().fileName).replace(/\.tsx?$/, "");
}

function highestVersion(versions: readonly InstalledPackage[]): InstalledPackage {
  const sorted = [...versions].sort((a, b) => compareVersions(a.version, b.version));
  return sorted[sorted.length - 1];
}

function loadInstalledHwOrigins(
  io: Io,
  index: ReadonlyMap<string, InstalledPackage[]>,
  checkedOut: ReadonlySet<string>,
): InstalledLegacyOrigin[] {
  return [...index]
    .sort(([a], [b]) => compareText(a, b))
    .flatMap(([name, versions]) => {
      const origin = HW_PACKAGE.exec(name)?.[1];
      if (origin === undefined || checkedOut.has(origin)) return [];
      const installed = loadPackageSources(io, highestVersion(versions));
      return [
        {
          origin,
          dir: installed.root,
          version: installed.version,
          packageName: name,
          apps: HW_APP_DEVICE_APPS[origin] as DeviceApps | undefined,
          hwPackage: true,
          files: installed.files,
          installed,
        },
      ];
    });
}

export function loadLegacyOrigins(
  io: Io,
  root: string,
  index: ReadonlyMap<string, InstalledPackage[]>,
): LegacyOrigins {
  const packagesDir = posix.join(root, LEGACY_PACKAGES_DIR);
  const hwDirs = io
    .listDir(packagesDir)
    .filter(name => name.startsWith("hw-") && io.isDirectory(posix.join(packagesDir, name)));
  const origins: LegacyOrigin[] = hwDirs.map(name => {
    const dir = posix.join(packagesDir, name);
    const manifest = readManifest(io, dir);
    return {
      origin: name,
      dir,
      version: manifest?.version,
      packageName: manifest?.name,
      apps: HW_APP_DEVICE_APPS[name] as DeviceApps | undefined,
      hwPackage: true,
      files: readSourceTree(io, posix.join(dir, "src")),
    };
  });
  const missingSources: string[] = [];
  for (const source of LEGACY_OS_SOURCES) {
    const dir = posix.join(root, source);
    if (io.isDirectory(dir)) {
      origins.push({
        origin: source,
        dir,
        apps: "os",
        hwPackage: false,
        files: readSourceTree(io, dir),
      });
    } else {
      missingSources.push(source);
    }
  }
  const installedHwOrigins = loadInstalledHwOrigins(io, index, new Set(hwDirs));
  const known = new Set([...hwDirs, ...installedHwOrigins.map(origin => origin.origin)]);
  const staleMappings = [
    ...Object.keys(HW_APP_DEVICE_APPS).filter(name => !known.has(name)),
    ...missingSources,
  ];
  return { origins, installedHwOrigins, staleMappings };
}

function detectSite(call: ts.CallExpression, evaluator: Evaluator): Site | undefined {
  if (!ts.isPropertyAccessExpression(call.expression)) return undefined;
  const method = call.expression.name.text;
  const [first] = call.arguments;
  if (method === "send" && TRANSPORT_RECEIVER.test(call.expression.expression.getText())) {
    if (first !== undefined && ts.isSpreadElement(first)) {
      return {
        node: call,
        args: evaluator.elements(first.expression) ?? [],
        triggersDisconnection: false,
      };
    }
    return call.arguments.length >= 4
      ? { node: call, args: [...call.arguments], triggersDisconnection: false }
      : undefined;
  }
  const request =
    method === "sendApdu" && first !== undefined ? evaluator.objectLiteral(first) : undefined;
  if (request === undefined) return undefined;
  const apdu = findProperty(evaluator, request, "apdu");
  const bytes = apdu === undefined ? undefined : unwrapExpression(apdu);
  const source = bytes !== undefined && ts.isNewExpression(bytes) ? bytes.arguments?.[0] : bytes;
  const disconnect = findProperty(evaluator, request, "triggersDisconnection");
  return {
    node: call,
    args: (source === undefined ? undefined : evaluator.elements(source)) ?? [],
    triggersDisconnection: disconnect?.kind === ts.SyntaxKind.TrueKeyword,
  };
}

function createExtractor(context: ExtractionContext, origin: LegacyOrigin): OriginExtraction {
  const { analysis, evaluator, display } = context;
  const result: OriginExtraction = {
    sends: [],
    findings: [],
    statusMessages: {},
    count: { sites: 0, resolved: 0 },
  };

  function loopFallback(site: Site, bindings: Bindings): LiteralPairs {
    const cla = site.args[0] === undefined ? undefined : unwrapExpression(site.args[0]);
    if (
      cla === undefined ||
      !ts.isPropertyAccessExpression(cla) ||
      !ts.isIdentifier(cla.expression)
    ) {
      return { pairs: [], masked: [] };
    }
    const scope = ts.findAncestor(site.node, ts.isFunctionLike) ?? site.node.getSourceFile();
    const extracted: LiteralPairs[] = [];
    walk(scope, node => {
      if (ts.isObjectLiteralExpression(node) && hasHeader(evaluator, node)) {
        extracted.push(pairsFromLiteral(evaluator, node, bindings));
      }
    });
    return {
      pairs: extracted.flatMap(entry => entry.pairs),
      masked: extracted.flatMap(entry => entry.masked),
    };
  }

  function expand(site: Site, at: ts.Node, bindings: Bindings, depth: number): Leaf[] {
    const cla = evaluator.numbers(site.args[0], bindings);
    const ins = evaluator.numbers(site.args[1], bindings);
    const [owner] = [...cla.parameters, ...ins.parameters].map(reference => reference.owner);
    const callers =
      owner === undefined || depth >= MAX_EXPANSION_DEPTH ? [] : evaluator.callSites(owner);
    if (callers.length > 0) {
      return callers.flatMap(caller =>
        expand(
          site,
          caller,
          new Map([...bindings, ...evaluator.bindCall(owner, caller)]),
          depth + 1,
        ),
      );
    }
    const direct = buildPairs(
      toBytes(cla),
      toBytes(ins),
      toBytes(evaluator.numbers(site.args[2], bindings)),
      toBytes(evaluator.numbers(site.args[3], bindings)),
    );
    const resolved = direct.pairs.length > 0 ? direct : loopFallback(site, bindings);
    return [{ at, pairs: resolved.pairs, masked: resolved.masked, owner }];
  }

  function record(site: Site) {
    const leaves = expand(site, site.node, new Map(), 0);
    result.count.sites++;
    if (leaves.some(leaf => leaf.pairs.length > 0)) result.count.resolved++;
    for (const leaf of leaves) {
      const file = display(leaf.at.getSourceFile().fileName);
      const line = lineOf(leaf.at);
      const label = labelOf(leaf.at);
      for (const value of leaf.masked) {
        result.findings.push({
          level: "warning",
          code: "masked-value",
          origin: origin.origin,
          file,
          line,
          message: `${label}: 0x${hex(value, 2)} does not fit in one byte and is sent as 0x${hex(value & 0xff, 2)}`,
        });
      }
      if (leaf.pairs.length > 0) {
        result.sends.push({
          origin: origin.origin,
          file,
          line,
          label,
          pairs: leaf.pairs,
          triggersDisconnection: site.triggersDisconnection,
        });
      } else {
        const reason =
          leaf.owner === undefined
            ? ""
            : ` (no call site of ${labelOf(leaf.owner.parameters[0])} binds them)`;
        result.findings.push({
          level: "warning",
          code: "unresolved-site",
          origin: origin.origin,
          file,
          line,
          message: `${label}: CLA/INS could not be resolved${reason}`,
        });
      }
    }
  }

  function addStatus(name: string, value: number | undefined) {
    if (value === undefined || !isStatusWord(value)) return;
    const key = hex(value, 4);
    if (!(key in result.statusMessages)) result.statusMessages[key] = humanise(name);
  }

  function readStatusConstants(sourceFile: ts.SourceFile) {
    for (const statement of sourceFile.statements) {
      if (ts.isEnumDeclaration(statement)) {
        for (const member of statement.members) {
          const value = analysis.checker.getConstantValue(member);
          addStatus(member.name.getText(), typeof value === "number" ? value : undefined);
        }
      } else if (
        ts.isVariableStatement(statement) &&
        (statement.declarationList.flags & ts.NodeFlags.Const) !== 0
      ) {
        for (const declaration of statement.declarationList.declarations) {
          const initializer =
            declaration.initializer === undefined
              ? undefined
              : unwrapExpression(declaration.initializer);
          if (initializer !== undefined && ts.isObjectLiteralExpression(initializer)) {
            for (const property of initializer.properties.filter(ts.isPropertyAssignment)) {
              const key = evaluator.propertyKey(property.name);
              if (key !== undefined)
                addStatus(key, singleNumber(evaluator.numbers(property.initializer)));
            }
          } else {
            addStatus(declaration.name.getText(), singleNumber(evaluator.numbers(initializer)));
          }
        }
      }
    }
  }

  for (const path of [...origin.files.keys()].sort()) {
    const sourceFile = analysis.sourceFile(path);
    walk(sourceFile, node => {
      const site = ts.isCallExpression(node) ? detectSite(node, evaluator) : undefined;
      if (site !== undefined) record(site);
    });
    readStatusConstants(sourceFile);
  }
  return result;
}

function importSpecifierOf(checker: ts.TypeChecker, expression: ts.Expression): string | undefined {
  const symbol = checker.getSymbolAtLocation(expression);
  const declaration = symbol?.declarations?.[0];
  const statement =
    declaration === undefined ? undefined : ts.findAncestor(declaration, ts.isImportDeclaration);
  const specifier = statement?.moduleSpecifier;
  return specifier !== undefined && ts.isStringLiteral(specifier) ? specifier.text : undefined;
}

function superclassesOf(analysis: AnalysisProgram, origin: LegacyOrigin) {
  const found: { specifier: string; node: ts.ClassDeclaration }[] = [];
  for (const path of [...origin.files.keys()].sort()) {
    walk(analysis.sourceFile(path), node => {
      if (!ts.isClassDeclaration(node)) return;
      const heritage = node.heritageClauses?.find(
        clause => clause.token === ts.SyntaxKind.ExtendsKeyword,
      );
      const superclass = heritage?.types[0]?.expression;
      const specifier =
        superclass === undefined ? undefined : importSpecifierOf(analysis.checker, superclass);
      if (specifier !== undefined && !specifier.startsWith(".")) found.push({ specifier, node });
    });
  }
  return found;
}

function packageContext(pkg: VirtualPackage): ExtractionContext {
  const analysis = createAnalysisProgram(pkg.files, createKitResolver([pkg]));
  return { analysis, evaluator: createEvaluator(analysis), display: path => path.slice(1) };
}

export function extractLegacy(input: LegacyExtractionInput): LegacyExtraction {
  const { io, root, origins, installedHwOrigins } = input;
  const files = new Map(origins.flatMap(origin => [...origin.files]));
  const analysis = createAnalysisProgram(files, createLegacyResolver(io, files));
  const context: ExtractionContext = {
    analysis,
    evaluator: createEvaluator(analysis),
    display: path => posix.relative(root, path),
  };
  const extraction: LegacyExtraction = {
    sends: [],
    inherits: [],
    statusMessages: {},
    findings: [],
    siteCounts: {},
    extraOrigins: [],
  };
  const merge = (origin: LegacyOrigin, extracted: OriginExtraction) => {
    extraction.sends.push(...extracted.sends);
    extraction.findings.push(...extracted.findings);
    extraction.siteCounts[origin.origin] = extracted.count;
    if (Object.keys(extracted.statusMessages).length > 0) {
      extraction.statusMessages[origin.origin] = extracted.statusMessages;
    }
  };
  for (const origin of origins) merge(origin, createExtractor(context, origin));
  for (const origin of installedHwOrigins) {
    const extracted = createExtractor(packageContext(origin.installed), origin);
    if (origin.apps !== undefined || extracted.count.sites > 0) {
      merge(origin, extracted);
      extraction.extraOrigins.push(origin);
    }
  }

  const npmOrigins = new Map<string, LegacyOrigin | undefined>();
  const loadNpmOrigin = (specifier: string, origin: LegacyOrigin, node: ts.Node) => {
    const dir = resolveFrom(io, origin.dir, specifier);
    const manifest = dir === undefined ? undefined : readManifest(io, dir);
    const pkg =
      dir === undefined || manifest === undefined
        ? undefined
        : loadPackageSources(io, {
            name: manifest.name,
            version: manifest.version,
            dir,
            workspace: false,
            manifest,
          });
    if (pkg === undefined || pkg.files.size === 0) {
      extraction.findings.push({
        level: "warning",
        code: "npm-base-unavailable",
        origin: origin.origin,
        file: context.display(node.getSourceFile().fileName),
        line: lineOf(node),
        message: `${specifier} has no readable TypeScript sources, so the APDUs it sends are not named`,
      });
      return undefined;
    }
    const npmOrigin: LegacyOrigin = {
      origin: `npm:${specifier}`,
      dir: pkg.root,
      version: pkg.version,
      apps: origin.apps,
      hwPackage: false,
      files: pkg.files,
    };
    const extracted = createExtractor(packageContext(pkg), npmOrigin);
    if (extracted.sends.length === 0) return undefined;
    merge(npmOrigin, extracted);
    extraction.extraOrigins.push(npmOrigin);
    return npmOrigin;
  };

  for (const origin of origins) {
    for (const { specifier, node } of superclassesOf(analysis, origin)) {
      const target = origins.find(candidate => candidate.packageName === specifier);
      if (!npmOrigins.has(specifier) && target === undefined) {
        npmOrigins.set(specifier, loadNpmOrigin(specifier, origin, node));
      }
      const from = target?.origin ?? npmOrigins.get(specifier)?.origin;
      if (
        from !== undefined &&
        !extraction.inherits.some(entry => entry.origin === origin.origin && entry.from === from)
      ) {
        extraction.inherits.push({ origin: origin.origin, from });
      }
    }
  }
  return extraction;
}

type HwTransportErrors = {
  StatusCodes: Record<string, number>;
  getAltStatusMessage: (code: number) => string | undefined | null;
};

function isHwTransportErrors(value: unknown): value is HwTransportErrors {
  const candidate = value as Partial<HwTransportErrors> | undefined;
  return (
    typeof candidate?.StatusCodes === "object" &&
    typeof candidate.getAltStatusMessage === "function"
  );
}

function loadOptionalModule(io: Io, path: string): unknown {
  try {
    return io.loadModule(path);
  } catch {
    return undefined;
  }
}

function errorsEntry(manifest: InstalledPackage["manifest"]): string | undefined {
  const exportsField = manifest.exports as
    | Record<string, Record<string, unknown> | undefined>
    | undefined;
  const target = exportsField?.["./errors"]?.require;
  return typeof target === "string" ? target : undefined;
}

export function readGenericStatuses(
  io: Io,
  index: Map<string, InstalledPackage[]>,
  preferredVersion: string | undefined,
): Record<string, string> | undefined {
  const installed = index.get(HW_TRANSPORT) ?? [];
  const pkg =
    installed.find(candidate => candidate.version === preferredVersion) ?? installed.at(-1);
  const entry = pkg === undefined ? undefined : errorsEntry(pkg.manifest);
  if (pkg === undefined || entry === undefined) return undefined;
  const errors = loadOptionalModule(io, posix.join(pkg.dir, entry));
  if (!isHwTransportErrors(errors)) return undefined;
  const generic: Record<string, string> = {};
  for (const [name, code] of Object.entries(errors.StatusCodes)) {
    const key = hex(code, 4);
    if (!(key in generic)) generic[key] = errors.getAltStatusMessage(code) ?? humanise(name);
  }
  return generic;
}
