import ts from "typescript";
import type { DmkLogFormat } from "../../src/pages/logsviewer-apdus/types.ts";
import {
  createAnalysisProgram,
  createEvaluator,
  createKitResolver,
  lineOf,
  unwrapExpression,
  walk,
} from "./analysis.mts";
import type { AnalysisProgram, Evaluator, ObjectSource } from "./analysis.mts";
import { DMK_LOG_FORMAT } from "./dmkLogFormat.mts";
import { compareText } from "./ordering.mts";
import { findProperty, hasHeader, hex, pairsFromLiteral } from "./pairs.mts";
import type { ExtractedCommand, Finding, VirtualPackage } from "./types.mts";

export const DMK_PACKAGE = "@ledgerhq/device-management-kit";

const STATUS_KEY = /^(0x)?[0-9a-f]{4}$/i;
const PROFILES_DIR = "/api/profiles/";
const DASHBOARD_CHECKS = new Set(["includes", "has"]);
const COMMAND_METHOD = /\bgetApdu\s*\(/;

export type KitExtraction = {
  commands: ExtractedCommand[];
  appNames: Map<string, string[]>;
  statusMessages: {
    global: Record<string, string>;
    byOrigin: Record<string, Record<string, string>>;
  };
  logTagApps: Record<string, string>;
  dashboardNames: string[];
  missingLogAnchors: string[];
  findings: Finding[];
};

export type KitExtractionInput = {
  program: AnalysisProgram;
  evaluator: Evaluator;
  packages: readonly VirtualPackage[];
  logFormat: DmkLogFormat;
};

type FileScan = {
  commands: ExtractedCommand[];
  statusMaps: Record<string, string>[];
};

function displayPath(virtualPath: string): string {
  return virtualPath.slice(1);
}

function memberNamed(declaration: ts.ClassDeclaration, name: string) {
  return declaration.members.filter(member => member.name?.getText() === name);
}

function declarationName(node: ts.Node): string | undefined {
  return ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)
    ? node.name?.getText()
    : undefined;
}

function single(values: { values: string[]; complete: boolean }): string | undefined {
  return values.complete && values.values.length === 1 ? values.values[0] : undefined;
}

export function extractKits(input: KitExtractionInput): KitExtraction {
  const { program, evaluator, packages, logFormat } = input;
  const commands: ExtractedCommand[] = [];
  const findings: Finding[] = [];
  const appNames = new Map<string, string[]>();
  const global: Record<string, string> = {};
  const byOrigin: Record<string, Record<string, string>> = {};
  const prefixes = new Map<string, Set<string>>();
  const dashboardNames = new Set<string>();

  function readCommand(declaration: ts.ClassDeclaration, origin: string, file: string) {
    const [nameMember] = memberNamed(declaration, "name").filter(ts.isPropertyDeclaration);
    const hasGetApdu = memberNamed(declaration, "getApdu").some(ts.isMethodDeclaration);
    const name =
      nameMember === undefined ? undefined : single(evaluator.strings(nameMember.initializer));
    if (name === undefined || !hasGetApdu) return undefined;
    const plainLiterals = new Set<ts.ObjectLiteralExpression>();
    const boundSources: ObjectSource[] = [];
    let builderFound = false;
    walk(declaration, node => {
      if (ts.isObjectLiteralExpression(node) && hasHeader(evaluator, node)) plainLiterals.add(node);
      if (ts.isNewExpression(node) && node.expression.getText() === "ApduBuilder") {
        builderFound = true;
        const [argument] = node.arguments ?? [];
        const source = argument === undefined ? undefined : evaluator.objectSource(argument);
        if (source === undefined || !hasHeader(evaluator, source.literal)) return;
        if (source.bindings.size === 0) plainLiterals.add(source.literal);
        else boundSources.push(source);
      }
    });
    const sources: ObjectSource[] = [
      ...[...plainLiterals].map(literal => ({ literal, bindings: new Map() })),
      ...boundSources,
    ];
    const pairs = sources.flatMap(source => {
      const extracted = pairsFromLiteral(evaluator, source.literal, source.bindings);
      for (const value of extracted.masked) {
        findings.push({
          level: "warning",
          code: "masked-value",
          origin,
          file,
          line: lineOf(source.literal),
          message: `${name}: 0x${hex(value, 2)} does not fit in one byte and is sent as 0x${hex(value & 0xff, 2)}`,
        });
      }
      return extracted.pairs;
    });
    const triggersDisconnection = memberNamed(declaration, "triggersDisconnection").some(
      member =>
        ts.isPropertyDeclaration(member) && member.initializer?.kind === ts.SyntaxKind.TrueKeyword,
    );
    const command: ExtractedCommand = {
      origin,
      name,
      file,
      line: lineOf(declaration),
      pairs,
      triggersDisconnection,
      stub: sources.length === 0 && !builderFound,
      statusMessages: {},
    };
    return command;
  }

  function readStatusMap(declaration: ts.VariableDeclaration): Record<string, string> | undefined {
    const initializer = declaration.initializer && unwrapExpression(declaration.initializer);
    if (initializer === undefined || !ts.isObjectLiteralExpression(initializer)) return undefined;
    const map: Record<string, string> = {};
    for (const property of initializer.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const key = evaluator.propertyKey(property.name);
      const value = evaluator.objectLiteral(property.initializer);
      if (key === undefined || !STATUS_KEY.test(key) || value === undefined) continue;
      const message = single(evaluator.strings(findProperty(evaluator, value, "message")));
      if (message !== undefined) map[key.toLowerCase().replace(/^0x/, "")] = message;
    }
    return Object.keys(map).length > 0 ? map : undefined;
  }

  function readLoggerPrefix(node: ts.CallExpression): string | undefined {
    const factory = node.expression;
    if (!ts.isCallExpression(factory) || !ts.isPropertyAccessExpression(factory.expression))
      return undefined;
    if (factory.expression.name.text !== "getLoggerFactory") return undefined;
    const [tags] = node.arguments;
    const first =
      tags !== undefined && ts.isArrayLiteralExpression(tags) ? tags.elements[0] : undefined;
    return single(evaluator.strings(first));
  }

  function readDashboardNames(declaration: ts.Node) {
    walk(declaration, node => {
      if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
      if (!DASHBOARD_CHECKS.has(node.expression.name.text)) return;
      for (const value of evaluator.strings(node.expression.expression).values)
        dashboardNames.add(value);
    });
  }

  function scanFile(pkg: VirtualPackage, path: string): FileScan {
    const scan: FileScan = { commands: [], statusMaps: [] };
    const file = displayPath(path);
    const isProfile = path.includes(PROFILES_DIR);
    const isDmk = pkg.name === DMK_PACKAGE;
    const kitAppNames = appNames.get(pkg.name) as string[];
    walk(program.sourceFile(path), node => {
      if (isDmk && declarationName(node) === "isDashboardName") readDashboardNames(node);
      if (ts.isClassDeclaration(node)) {
        const command = readCommand(node, pkg.name, file);
        if (command !== undefined) scan.commands.push(command);
      } else if (ts.isVariableDeclaration(node)) {
        if (node.name.getText() === "APP_NAME") {
          kitAppNames.push(...evaluator.strings(node.initializer).values);
        }
        const statusMap = readStatusMap(node);
        if (statusMap !== undefined) scan.statusMaps.push(statusMap);
      } else if (isProfile && ts.isPropertyAssignment(node) && node.name.getText() === "appName") {
        kitAppNames.push(...evaluator.strings(node.initializer).values);
      } else if (ts.isCallExpression(node)) {
        const prefix = readLoggerPrefix(node);
        if (prefix !== undefined)
          prefixes.set(prefix, (prefixes.get(prefix) ?? new Set()).add(pkg.name));
      }
    });
    return scan;
  }

  const sortedPackages = [...packages].sort((a, b) => compareText(a.name, b.name));
  for (const pkg of sortedPackages) {
    appNames.set(pkg.name, []);
    for (const path of [...pkg.files.keys()].sort()) {
      const scan = scanFile(pkg, path);
      const statusMessages = Object.assign({}, ...scan.statusMaps) as Record<string, string>;
      if (scan.commands.length > 0) {
        for (const command of scan.commands) commands.push({ ...command, statusMessages });
      } else if (pkg.name === DMK_PACKAGE) {
        Object.assign(global, statusMessages);
      } else if (scan.statusMaps.length > 0) {
        byOrigin[pkg.name] = { ...byOrigin[pkg.name], ...statusMessages };
      }
    }
    appNames.set(pkg.name, [...new Set(appNames.get(pkg.name))].sort());
  }

  const logTagApps: Record<string, string> = {};
  for (const [prefix, kits] of [...prefixes].sort(([a], [b]) => compareText(a, b))) {
    const [kit] = kits;
    const apps = appNames.get(kit) as string[];
    if (kits.size === 1 && apps.length === 1) logTagApps[prefix] = apps[0];
  }

  const dmkFiles =
    packages.find(pkg => pkg.name === DMK_PACKAGE)?.files ?? new Map<string, string>();
  const dmkContents = [...dmkFiles.values()];
  const missingLogAnchors = Object.values(logFormat).filter(
    anchor => !dmkContents.some(content => content.includes(anchor)),
  );

  return {
    commands,
    appNames,
    statusMessages: { global, byOrigin },
    logTagApps,
    dashboardNames: [...dashboardNames].sort(),
    missingLogAnchors,
    findings,
  };
}

export function shipsCommands(pkg: VirtualPackage): boolean {
  const shipsSourceMaps = pkg.mapCount > pkg.emptyMaps;
  const mentionsCommands = [...pkg.files.values()].some(content => COMMAND_METHOD.test(content));
  if (!shipsSourceMaps || !mentionsCommands) return false;
  const program = createAnalysisProgram(pkg.files, createKitResolver([pkg]));
  const { commands } = extractKits({
    program,
    evaluator: createEvaluator(program),
    packages: [pkg],
    logFormat: DMK_LOG_FORMAT,
  });
  return commands.some(command => command.pairs.length > 0);
}
