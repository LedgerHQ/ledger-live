// Rationale and options: support/lint/README.md#legacy-ui.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { serverFS } from "@typescript/native/fs";
import { API } from "@typescript/native/sync";

import { appRoot } from "./families-folder.js";
import { FILE_WAIVERS, FOLDER_WAIVERS } from "./legacy-ui-waivers.mts";
import { isSpecifierCall } from "./specifier-calls.js";

const LUMEN =
  "Use Lumen instead: .agents/skills/ldls-native/SKILL.md (Mobile), .agents/skills/ldls-web/SKILL.md (Desktop).";

const MESSAGES = {
  legacyImport: (specifier: unknown) =>
    `Legacy UI module "${String(specifier)}": do not import it. ${LUMEN}`,
  bannedComponent: (component: string) =>
    `Legacy UI component ${component} reached zero uses and is banned. ${LUMEN}`,
};

const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const ALIAS_PREFIX = "~/";

let api: API | undefined;

/** Started on the first `~/` entry, so an app without one never parses a tsconfig. */
function server(): API {
  if (!api) {
    const started = new API({
      cwd: process.cwd(),
      fs: {
        directoryExists: serverFS.useOS,
        fileExists: serverFS.useOS,
        getAccessibleEntries: () => ({ files: [], directories: [], symlinks: [] }),
        readFile: serverFS.useOS,
        realpath: serverFS.useOS,
        stat: serverFS.useOS,
        writeFile: serverFS.error,
        removeFile: serverFS.error,
      },
    });
    process.once("exit", () => started.close());
    api = started;
  }
  return api;
}

export interface LegacyUiOptions {
  /**
   * The legacy modules: a specifier matches an entry or a subpath of it. An entry starting with `~/` also
   * matches any specifier the app's tsconfig resolves to the same file or folder.
   */
  modules: string[];
  /** Components that reached zero: `no-banned-component` reports any import or JSX element of them. */
  bannedComponents?: string[];
}

interface Waivers {
  /** The folder the waiver keys are relative to. */
  repoRoot: string;
  /** Files `no-legacy-import` skips. */
  fileWaivers: Record<string, string>;
  /** Globs of files no rule checks. */
  folderWaivers: Record<string, string>;
}

interface Literal {
  type?: string;
  value?: unknown;
  expressions?: unknown[];
  quasis?: { value?: { cooked?: string | null } }[];
}

/**
 * The module specifier a node holds. A template literal without a substitution is as fixed as a string, so
 * its cooked text is the specifier; one with a substitution is built at run time and has none.
 */
function specifierOf(node: Literal | null | undefined): unknown {
  if (node?.type === "TemplateLiteral") {
    return node.expressions?.length === 0 ? node.quasis?.[0]?.value?.cooked : undefined;
  }
  return node?.value;
}

interface ImportSpecifierNode {
  type: string;
  local?: { name?: string };
  imported?: { name?: string; value?: string };
}

interface ImportDeclarationNode {
  type: string;
  source?: Literal | null;
  specifiers?: ImportSpecifierNode[];
}

interface ProgramNode {
  body?: ImportDeclarationNode[];
}

interface JsxName {
  type: string;
  name?: string;
  object?: JsxName;
  property?: { name?: string };
}

interface ScopeVariable {
  defs: { type: string }[];
}

interface Scope {
  set: Map<string, ScopeVariable>;
  upper: Scope | null;
}

/** The parts of oxlint's rule context the rules read. */
interface RuleContext {
  filename?: string;
  options?: unknown[];
  sourceCode: { getScope(node: object): Scope | null };
  report(descriptor: { message: string; node: object }): void;
}

type Visitors = Record<string, (node: never) => void> & { before?: () => boolean | void };

const SCHEMA = [
  {
    type: "object",
    properties: {
      modules: { type: "array", items: { type: "string" } },
      bannedComponents: { type: "array", items: { type: "string" } },
    },
    required: ["modules"],
    additionalProperties: false,
  },
];

const globCache = new Map<string, RegExp>();

/** `**` spans folders, `*` and `?` stay within one. */
function globToRegExp(glob: string): RegExp {
  const cached = globCache.get(glob);
  if (cached) return cached;
  let pattern = "";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === "*" && glob[i + 1] === "*") {
      const followedBySlash = glob[i + 2] === "/";
      pattern += followedBySlash ? "(?:.*/)?" : ".*";
      i += followedBySlash ? 2 : 1;
    } else if (char === "*") pattern += "[^/]*";
    else if (char === "?") pattern += "[^/]";
    else pattern += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  const regExp = new RegExp(`^${pattern}$`);
  globCache.set(glob, regExp);
  return regExp;
}

/** The posix path of an absolute `filename` from the repo root, the key of a waiver. */
function repoPath(repoRoot: string, filename: string): string {
  return path.relative(repoRoot, filename).split(path.sep).join("/");
}

/** Whether one of the folder waiver globs matches `file`, a posix path from the repo root. */
function isInFolderWaiver(file: string, folderWaivers: Record<string, string>): boolean {
  return Object.keys(folderWaivers).some(glob => globToRegExp(glob).test(file));
}

interface AppResolver {
  /** The file a specifier loads from a directory, through the app's tsconfig `paths` and module resolution. */
  resolve(specifier: string, containingDirectory: string): string | null;
  /** Each alias entry's resolved file, or its folder when it resolves to an index file. */
  targets: Map<string, string | null>;
}

const resolverCache = new Map<string, AppResolver | null>();

/** The resolver of the app at `root`, built once from its tsconfig.json. */
function appResolver(root: string): AppResolver | null {
  if (resolverCache.has(root)) return resolverCache.get(root) ?? null;
  let resolver: AppResolver | null = null;
  const configFile = path.join(root, "tsconfig.json");
  if (fs.existsSync(configFile)) {
    const tsServer = server();
    const { config } = tsServer.readConfigFile(configFile);
    const { options } = tsServer.parseJsonConfigFileContent(config ?? {}, {
      configFileName: configFile,
    });
    const moduleResolver = tsServer.createModuleResolver(options);
    const resolutions = new Map<string, string | null>();
    resolver = {
      resolve(specifier, containingDirectory) {
        const key = `${containingDirectory}\0${specifier}`;
        if (!resolutions.has(key)) {
          const { resolvedModule } = moduleResolver.resolveModuleName(
            specifier,
            containingDirectory,
          );
          const file = resolvedModule?.resolvedFileName;
          resolutions.set(key, file === undefined ? null : realpath(file));
        }
        return resolutions.get(key) ?? null;
      },
      targets: new Map(),
    };
  }
  resolverCache.set(root, resolver);
  return resolver;
}

/** The file the entry resolves to, or its folder when that file is an index. */
function aliasTarget(resolver: AppResolver, root: string, entry: string): string | null {
  if (!resolver.targets.has(entry)) {
    const file = resolver.resolve(entry, root);
    const isIndex = file !== null && path.basename(file).startsWith("index.");
    resolver.targets.set(entry, file !== null && isIndex ? path.dirname(file) : file);
  }
  return resolver.targets.get(entry) ?? null;
}

/** Whether the absolute path `resolved` is `target` or below it. */
function isAtOrBelow(resolved: string, target: string): boolean {
  return resolved === target || resolved.startsWith(target + path.sep);
}

/** The file with its symlinks resolved, so an importer and a resolution compare equal. */
function realpath(file: string): string {
  try {
    return fs.realpathSync.native(file);
  } catch {
    return file;
  }
}

/**
 * Whether a specifier loads an alias entry, spelled as the entry or as anything the app's TypeScript resolver
 * resolves to it. The files of the entry itself do not count, whatever the spelling: they are the legacy
 * module, not one of its consumers.
 */
function isAliasEntryImport(specifier: string, filename: string, entry: string): boolean {
  const direct = specifier === entry || specifier.startsWith(`${entry}/`);
  const root = appRoot(path.dirname(filename));
  const resolver = root && appResolver(root);
  const target = root && resolver ? aliasTarget(resolver, root, entry) : null;
  if (!resolver || target === null) return direct;
  const importer = realpath(filename);
  if (isAtOrBelow(importer, target)) return false;
  if (direct) return true;
  const resolved = resolver.resolve(specifier, path.dirname(importer));
  return resolved !== null && isAtOrBelow(resolved, target);
}

/** Whether the specifier, imported by `filename`, names one of the legacy modules. */
function isLegacyModule(
  specifier: unknown,
  filename: string | undefined,
  modules: string[] = [],
): boolean {
  if (typeof specifier !== "string") return false;
  return modules.some(entry => {
    if (entry.startsWith(ALIAS_PREFIX) && typeof filename === "string") {
      return isAliasEntryImport(specifier, filename, entry);
    }
    return specifier === entry || specifier.startsWith(`${entry}/`);
  });
}

interface LegacyBinding {
  /** The imported name, or the local name of a default import. */
  component: string;
  /** Whether it is a namespace import, whose members are the components. */
  namespace: boolean;
}

/** The local bindings a file imports from the legacy modules, keyed by local name. */
function legacyBindings(
  program: ProgramNode,
  filename: string | undefined,
  modules: string[],
): Map<string, LegacyBinding> {
  const bindings = new Map<string, LegacyBinding>();
  for (const statement of program.body ?? []) {
    if (statement.type !== "ImportDeclaration") continue;
    if (!isLegacyModule(statement.source?.value, filename, modules)) continue;
    for (const specifier of statement.specifiers ?? []) {
      const local = specifier.local?.name;
      if (!local) continue;
      const component =
        specifier.type === "ImportSpecifier" ? (importedName(specifier) ?? "") : local;
      bindings.set(local, {
        component,
        namespace: specifier.type === "ImportNamespaceSpecifier",
      });
    }
  }
  return bindings;
}

/**
 * The component path of a JSX name, from the binding of its root and the member path below it:
 * `<UI.Flex />` of a namespace import is `Flex`.
 */
function componentPath(binding: LegacyBinding, rest: string[]): string[] {
  return binding.namespace ? rest : [binding.component, ...rest];
}

/** Whether `name`, seen from `node`, is an import binding and not a local that shadows it. */
function refersToImport(context: RuleContext, node: object, name: string): boolean {
  for (let scope = context.sourceCode.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(name);
    if (variable) return variable.defs.some(def => def.type === "ImportBinding");
  }
  return false;
}

function importedName(specifier: ImportSpecifierNode): string | undefined {
  return specifier.imported?.name ?? specifier.imported?.value;
}

/** The root identifier of a JSX element name and the member path below it. */
function splitJsxName(name: JsxName): { root: string; rest: string[] } | null {
  if (name.type === "JSXIdentifier") return { root: name.name ?? "", rest: [] };
  if (name.type === "JSXMemberExpression" && name.object) {
    const object = splitJsxName(name.object);
    return object && { root: object.root, rest: [...object.rest, name.property?.name ?? ""] };
  }
  return null;
}

/**
 * The rule, reading its options in `before()` and skipping a waived file. `honoursFileWaivers` says whether a
 * file waiver silences the rule too, not only a folder waiver.
 */
function legacyUiRule(
  waivers: Waivers,
  honoursFileWaivers: boolean,
  createOnce: (context: RuleContext, state: { options: LegacyUiOptions }) => Visitors,
) {
  return {
    meta: { schema: SCHEMA },
    createOnce(context: RuleContext): Visitors {
      const state: { options: LegacyUiOptions } = { options: { modules: [] } };
      const visitors = createOnce(context, state);
      return {
        ...visitors,
        before() {
          state.options = (context.options?.[0] as LegacyUiOptions | undefined) ?? { modules: [] };
          if (typeof context.filename === "string") {
            const file = repoPath(waivers.repoRoot, realpath(context.filename));
            if (isInFolderWaiver(file, waivers.folderWaivers)) return false;
            if (honoursFileWaivers && Object.hasOwn(waivers.fileWaivers, file)) return false;
          }
          return visitors.before?.();
        },
      };
    },
  };
}

/** The `legacy-ui` plugin, skipping the files and folders the waivers name, compared by real path. */
function createLegacyUiPlugin(waivers: Waivers) {
  const realWaivers = { ...waivers, repoRoot: realpath(waivers.repoRoot) };
  const noLegacyImport = legacyUiRule(realWaivers, true, (context, state) => {
    function check(literal: Literal | null | undefined, node: object) {
      const specifier = specifierOf(literal);
      if (isLegacyModule(specifier, context.filename, state.options.modules)) {
        context.report({
          message: MESSAGES.legacyImport(specifier),
          node,
        });
      }
    }

    function checkSource(node: { source?: Literal | null }) {
      check(node.source, node);
    }

    return {
      ImportDeclaration: checkSource,
      ExportNamedDeclaration: checkSource,
      ExportAllDeclaration: checkSource,
      ImportExpression: checkSource,
      TSImportType: checkSource,
      TSExternalModuleReference(node: { expression?: Literal }) {
        check(node.expression, node);
      },
      CallExpression(node: Parameters<typeof isSpecifierCall>[0] & { arguments?: Literal[] }) {
        if (isSpecifierCall(node)) check(node.arguments?.[0], node);
      },
    };
  });

  const noBannedComponent = legacyUiRule(realWaivers, false, (context, state) => {
    let bindings = new Map<string, LegacyBinding>();
    let banned = new Set<string>();

    function report(component: string, node: object) {
      context.report({
        message: MESSAGES.bannedComponent(component),
        node,
      });
    }

    return {
      Program(program: ProgramNode) {
        banned = new Set(state.options.bannedComponents ?? []);
        bindings =
          banned.size === 0
            ? new Map()
            : legacyBindings(program, context.filename, state.options.modules);
        for (const statement of program.body ?? []) {
          if (statement.type !== "ImportDeclaration") continue;
          for (const specifier of statement.specifiers ?? []) {
            const binding = bindings.get(specifier.local?.name ?? "");
            if (binding && !binding.namespace && banned.has(binding.component)) {
              report(binding.component, specifier);
            }
          }
        }
      },
      JSXOpeningElement(node: { name: JsxName }) {
        const name = splitJsxName(node.name);
        const binding = name && bindings.get(name.root);
        if (!name || !binding || !refersToImport(context, node, name.root)) return;
        const [component, ...rest] = componentPath(binding, name.rest);
        const full = [component, ...rest].join(".");
        if (banned.has(component)) report(component, node);
        else if (banned.has(full)) report(full, node);
      },
    };
  });

  return {
    meta: { name: "legacy-ui" },
    rules: {
      "no-legacy-import": noLegacyImport,
      "no-banned-component": noBannedComponent,
    },
  };
}

export { createLegacyUiPlugin, globToRegExp, isInFolderWaiver, isLegacyModule, repoPath };

export default createLegacyUiPlugin({
  repoRoot: REPO_ROOT,
  fileWaivers: FILE_WAIVERS,
  folderWaivers: FOLDER_WAIVERS,
});
