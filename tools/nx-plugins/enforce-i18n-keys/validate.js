const fs = require("fs");
const path = require("path");
const { API, JsxEmit, ModuleKind, ModuleResolutionKind } = require("@typescript/native/sync");
const { ScriptTarget } = require("@typescript/native/ast");
const { serverFS } = require("@typescript/native/fs");
const ts = require("@typescript/native/ast/is");

const ROOT = path.resolve(__dirname, "../../..");
const SCANNED_LAYERS = ["features", "domain", "shared"];
const WORKSPACE_ROOTS = [
  "apps",
  "libs",
  "features",
  "domain",
  "shared",
  "support",
  "devtools",
  "tools",
  "tests",
  "e2e",
];
const IGNORED_DIRS = new Set([
  "node_modules",
  "lib",
  "lib-es",
  "dist",
  "build",
  "__tests__",
  "testing",
]);
const SOURCE_FILE = /\.(ts|tsx)$/;
const TEST_FILE = /\.(test|spec)\.(ts|tsx)$|\.d\.ts$/;
// English CLDR plural categories: a plural call resolves `key_one` / `key_other`.
const ENGLISH_PLURAL_FORMS = ["one", "other"];

const APPS = {
  Desktop: {
    dir: "apps/ledger-live-desktop",
    namespace: "app",
    catalog: "apps/ledger-live-desktop/static/i18n/en/app.json",
  },
  Mobile: {
    dir: "apps/ledger-live-mobile",
    namespace: "common",
    catalog: "apps/ledger-live-mobile/src/locales/en/common.json",
  },
};
const WEB_ONLY = /\.web\.(ts|tsx)$/;
const NATIVE_ONLY = /\.native\.(ts|tsx)$/;
const MAX_COMBINATIONS = 500;
const TRANSLATE_NAMES = new Set(["t", "translate"]);
const I18N_OWNERS = new Set(["i18n", "i18next"]);
// Third-party packages whose types can yield key unions (z.infer of a z.enum), resolved from node_modules.
const EXTERNAL_TYPES = new Set(["zod"]);

function flatten(node, prefix, out) {
  for (const [k, v] of Object.entries(node)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === "object") flatten(v, key, out);
    else out.add(key);
  }
  return out;
}

function loadCatalog(relPath) {
  return flatten(JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8")), "", new Set());
}

function hasKey(catalog, key, { plural = false } = {}) {
  if (catalog.has(key)) return true;
  return plural && ENGLISH_PLURAL_FORMS.every(form => catalog.has(`${key}_${form}`));
}

function readPackage(dir) {
  const file = path.join(dir, "package.json");
  if (!fs.existsSync(file)) return null;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  const deps = Object.keys({
    ...json.dependencies,
    ...json.peerDependencies,
    ...json.optionalDependencies,
  });
  return { name: json.name, dir, deps };
}

function* packageDirs(dir, pruned = IGNORED_DIRS) {
  if (fs.existsSync(path.join(dir, "package.json"))) yield dir;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !pruned.has(entry.name) && !entry.name.startsWith(".")) {
      yield* packageDirs(path.join(dir, entry.name), pruned);
    }
  }
}

// Every workspace package, so a scanned package reached through libs/ or support/ still gets its apps.
function allWorkspacePackages() {
  const pruned = new Set([...IGNORED_DIRS, "src"]);
  const packages = new Map();
  for (const root of WORKSPACE_ROOTS) {
    const rootDir = path.join(ROOT, root);
    if (!fs.existsSync(rootDir)) continue;
    for (const dir of packageDirs(rootDir, pruned)) {
      const pkg = readPackage(dir);
      if (pkg) packages.set(pkg.name, pkg);
    }
  }
  return packages;
}

function isScanned(dir) {
  return SCANNED_LAYERS.some(layer => dir.startsWith(path.join(ROOT, layer) + path.sep));
}

// Scanned package dir -> apps reaching it through workspace dependencies, however many hops away.
function consumersOf(packages, appDeps) {
  const consumers = new Map(
    [...packages.values()].filter(pkg => isScanned(pkg.dir)).map(pkg => [pkg.dir, new Set()]),
  );
  for (const [app, deps] of Object.entries(appDeps)) {
    const seen = new Set();
    const stack = [...deps];
    while (stack.length > 0) {
      const name = stack.pop();
      const pkg = packages.get(name);
      if (!pkg || seen.has(name)) continue;
      seen.add(name);
      consumers.get(pkg.dir)?.add(app);
      stack.push(...pkg.deps);
    }
  }
  return consumers;
}

function resolveConsumers() {
  const appDeps = Object.fromEntries(
    Object.entries(APPS).map(([app, { dir }]) => [app, readPackage(path.join(ROOT, dir)).deps]),
  );
  return consumersOf(allWorkspacePackages(), appDeps);
}

function owningPackageDir(file, consumers) {
  for (let dir = path.dirname(file); ; dir = path.dirname(dir)) {
    if (consumers.has(dir)) return dir;
    if (dir === path.dirname(dir)) return null;
  }
}

function appsForFile(file, consumers) {
  const dir = owningPackageDir(file, consumers);
  const apps = dir ? [...consumers.get(dir)] : Object.keys(APPS);
  if (WEB_ONLY.test(file)) return apps.filter(app => app === "Desktop");
  if (NATIVE_ONLY.test(file)) return apps.filter(app => app === "Mobile");
  return apps;
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) yield* walk(path.join(dir, entry.name));
    } else if (SOURCE_FILE.test(entry.name) && !TEST_FILE.test(entry.name)) {
      yield path.join(dir, entry.name);
    }
  }
}

function isStringLiteralNode(node) {
  return ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
}

function unwrap(node) {
  let n = node;
  while (
    ts.isParenthesizedExpression(n) ||
    ts.isAsExpression(n) ||
    ts.isSatisfiesExpression(n) ||
    ts.isNonNullExpression(n) ||
    ts.isTypeAssertion(n)
  ) {
    n = n.expression;
  }
  return n;
}

function cartesian(parts) {
  let out = [""];
  for (const part of parts) {
    if (out.length * part.length > MAX_COMBINATIONS) return null;
    out = out.flatMap(prefix => part.map(p => prefix + p));
  }
  return out;
}

// Union of string literal types -> values, null when any member is open (string, any, ...)
function typeValues(type) {
  if (type.isStringLiteralType()) return [type.value];
  if (!type.isUnionType()) return null;
  const values = [];
  for (const member of type.getTypes()) {
    if (!member.isStringLiteralType()) return null;
    values.push(member.value);
  }
  return values;
}

// All possible string values of an expression, or null when unverifiable.
function resolveValues(node, checker) {
  const expr = unwrap(node);
  if (isStringLiteralNode(expr)) return [expr.text];
  if (ts.isConditionalExpression(expr)) {
    const whenTrue = resolveValues(expr.whenTrue, checker);
    const whenFalse = resolveValues(expr.whenFalse, checker);
    return whenTrue && whenFalse ? [...new Set([...whenTrue, ...whenFalse])] : null;
  }
  if (ts.isTemplateExpression(expr)) {
    const parts = [[expr.head.text]];
    for (const span of expr.templateSpans) {
      const values = resolveValues(span.expression, checker);
      if (!values) return null;
      parts.push(values, [span.literal.text]);
    }
    return cartesian(parts);
  }
  const values = typeValues(checker.getTypeAtLocation(expr));
  return values && values.length <= MAX_COMBINATIONS ? values : null;
}

function enclosingInitializer(decl) {
  for (let n = decl; n; n = n.parent) {
    if (ts.isVariableDeclaration(n)) return n.initializer ? unwrap(n.initializer) : null;
  }
  return null;
}

// Property name of identifier and quoted keys alike ({ count } and { "count" }).
function propertyName(prop) {
  const name = prop.name;
  if (name && (ts.isIdentifier(name) || ts.isStringLiteral(name))) return name.text;
  return "";
}

// The value expression of an options property, including the `{ keyPrefix }` shorthand.
function optionValue(prop, name) {
  if (ts.isPropertyAssignment(prop) && propertyName(prop) === name) return prop.initializer;
  if (ts.isShorthandPropertyAssignment(prop) && prop.name.text === name) return prop.name;
  return null;
}

// Possible key prefixes of a useTranslation() call: [""] when none, null when unresolvable.
function keyPrefixOf(init, checker) {
  if (!init || !ts.isCallExpression(init) || init.arguments.length < 2) return [""];
  const opts = init.arguments[1];
  if (!ts.isObjectLiteralExpression(opts)) return null;
  for (const prop of opts.properties) {
    if (ts.isSpreadAssignment(prop)) return null;
    const value = optionValue(prop, "keyPrefix");
    if (value) return resolveValues(value, checker);
  }
  return [""];
}

function isUseTranslationCall(node) {
  return (
    ts.isCallExpression(node) &&
    ts.isIdentifier(node.expression) &&
    node.expression.text === "useTranslation"
  );
}

function ownerName(expr) {
  if (ts.isIdentifier(expr)) return expr.text;
  return ts.isPropertyAccessExpression(expr) ? expr.name.text : "";
}

// { prefixes, ns } when `source` is a useTranslation() call or a known i18n instance, otherwise null.
function translatorSource(source, checker) {
  if (isUseTranslationCall(source)) {
    return { prefixes: keyPrefixOf(source, checker), ns: hookNamespace(source, checker) };
  }
  return I18N_OWNERS.has(ownerName(source)) ? { prefixes: [""] } : null;
}

// Namespace passed to useTranslation("ns"), when it is a single literal.
function hookNamespace(call, checker) {
  const arg = call.arguments[0];
  const values = arg ? resolveValues(arg, checker) : null;
  return values && values.length === 1 ? values[0] : null;
}

// Nearest enclosing declaration that gives a binding its value: its initializer, or "parameter".
function bindingOrigin(decl) {
  for (let n = decl; n; n = n.parent) {
    if (ts.isParameterDeclaration(n)) return "parameter";
    if (ts.isVariableDeclaration(n)) return n.initializer ? unwrap(n.initializer) : null;
  }
  return null;
}

function isI18nextImport(decl) {
  const specifier = decl.parent?.parent?.parent?.moduleSpecifier;
  return (decl.propertyName ?? decl.name).text === "t" && specifier?.text === "i18next";
}

// Returns { prefixes } when the callee is a translation function, otherwise null.
function translatorOf(callee, checker, symbols) {
  if (ts.isPropertyAccessExpression(callee)) {
    return callee.name.text === "t" ? translatorSource(callee.expression, checker) : null;
  }
  if (!ts.isIdentifier(callee)) return null;
  const symbol = symbols.get(callee);
  const decl = (symbol?.valueDeclaration ?? symbol?.declarations?.[0])?.resolve();
  if (!decl) return TRANSLATE_NAMES.has(callee.text) ? { prefixes: [""] } : null;
  if (ts.isBindingElement(decl)) {
    if ((decl.propertyName ?? decl.name).getText() !== "t") return null;
    const origin = bindingOrigin(decl);
    if (origin === "parameter") return callee.text === "t" ? { prefixes: [""] } : null;
    return origin ? translatorSource(origin, checker) : null;
  }
  if (ts.isVariableDeclaration(decl) && decl.initializer) {
    const init = unwrap(decl.initializer);
    if (ts.isPropertyAccessExpression(init) && init.name.text === "t") {
      return translatorSource(init.expression, checker);
    }
    return null;
  }
  if (ts.isParameterDeclaration(decl)) return callee.text === "t" ? { prefixes: [""] } : null;
  if (ts.isImportSpecifier(decl)) return isI18nextImport(decl) ? { prefixes: [""] } : null;
  return null;
}

function contextOf(call, checker) {
  const opts = call.arguments[1];
  if (!opts || !ts.isObjectLiteralExpression(opts)) return [];
  for (const prop of opts.properties) {
    const value = optionValue(prop, "context");
    if (value) return resolveValues(value, checker) ?? [];
  }
  return [];
}

// A non-literal options argument may carry count: assume plural rather than report a false miss.
function hasCountOption(call) {
  const opts = call.arguments[1];
  if (!opts) return false;
  if (!ts.isObjectLiteralExpression(opts)) return true;
  return opts.properties.some(
    prop => ts.isSpreadAssignment(prop) || propertyName(prop) === "count",
  );
}

function isTransI18nKey(node) {
  return (
    ts.isJsxAttribute(node) &&
    node.name.getText() === "i18nKey" &&
    node.initializer !== undefined &&
    node.parent.parent.tagName.getText() === "Trans"
  );
}

function hasCountAttribute(attribute) {
  const element = attribute.parent.parent;
  return element.attributes.properties.some(
    prop => ts.isJsxSpreadAttribute(prop) || prop.name.getText() === "count",
  );
}

function splitNamespace(value) {
  const match = /^([A-Za-z0-9_-]+):(.*)$/.exec(value);
  return match ? { ns: match[1], key: match[2] } : { ns: null, key: value };
}

// Workspace package name -> source entry, so cross-package literal types resolve without built libs.
function workspaceEntries() {
  const entries = new Map();
  for (const layer of SCANNED_LAYERS) {
    for (const dir of packageDirs(path.join(ROOT, layer))) {
      const json = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
      const entry = path.join(dir, json.types ?? json.main ?? "");
      if (json.name && SOURCE_FILE.test(entry) && fs.existsSync(entry))
        entries.set(json.name, entry);
    }
  }
  return entries;
}

// A resolve callback calling into its own server deadlocks, hence a separate resolver server.
let servers;
function tsServers() {
  servers ??= {
    program: new API({ cwd: ROOT }),
    resolver: new API({ cwd: ROOT }),
    config: new API({
      cwd: ROOT,
      fs: {
        directoryExists: serverFS.useOS,
        fileExists: serverFS.useOS,
        // Source files are not listed: only the options are read, never a program.
        getAccessibleEntries: () => ({ files: [], directories: [], symlinks: [] }),
        readFile: serverFS.useOS,
        realpath: serverFS.useOS,
        stat: serverFS.useOS,
        writeFile: serverFS.error,
        removeFile: serverFS.error,
      },
    }),
  };
  return servers;
}

function closeServers() {
  if (!servers) return;
  Object.values(servers).forEach(server => server.close());
  servers = undefined;
}

function packageDirOf(dir, cache) {
  if (cache.has(dir)) return cache.get(dir);
  const parent = path.dirname(dir);
  let found = null;
  if (fs.existsSync(path.join(dir, "package.json"))) found = dir;
  else if (parent !== dir) found = packageDirOf(parent, cache);
  cache.set(dir, found);
  return found;
}

function messageOf(diagnostic) {
  return [diagnostic.text, ...(diagnostic.messageChain ?? []).map(messageOf)].join("\n");
}

function readTsconfigOptions(tsconfig) {
  const { config } = tsServers();
  const { config: json, error } = config.readConfigFile(tsconfig);
  const { options, errors } = config.parseJsonConfigFileContent(json, { configFileName: tsconfig });
  const NO_INPUTS = 18003;
  const fatal = [error, ...errors].filter(d => d !== undefined && d.code !== NO_INPUTS);
  if (fatal.length > 0) {
    throw new Error(`${tsconfig}: ${fatal.map(messageOf).join("\n")}`);
  }
  return options;
}

function platformOf(file) {
  return /\.(native|web)\.[cm]?[jt]sx?$/.exec(file)?.[1] ?? null;
}

// A `.native` or `.web` file resolves with its package's platform tsconfig, so a de-suffixed import
// finds its platform twin. Shared files keep `fallback`: their twin imports stay unverifiable.
// A resolve callback only knows the containing directory, hence one program per platform.
function platformResolverFactory(fallback) {
  const { resolver } = tsServers();
  const packageOfDir = new Map();
  const resolvers = new Map();
  const resolverFor = options => {
    if (!resolvers.has(options)) resolvers.set(options, resolver.createModuleResolver(options));
    return resolvers.get(options);
  };
  const resolverOf = (platform, containingDirectory) => {
    const pkg = platform && packageDirOf(containingDirectory, packageOfDir);
    if (!pkg) return resolverFor(fallback);
    const tsconfig = path.join(pkg, `tsconfig.${platform}.json`);
    if (!resolvers.has(tsconfig)) {
      const options = fs.existsSync(tsconfig) ? readTsconfigOptions(tsconfig) : fallback;
      resolvers.set(tsconfig, resolverFor(options));
    }
    return resolvers.get(tsconfig);
  };
  const dispose = () => new Set(resolvers.values()).forEach(resolver => resolver.dispose());
  return { resolverOf, dispose };
}

// Only relative imports, workspace packages and EXTERNAL_TYPES are followed: no built libs needed.
function createProgram(files) {
  const options = {
    noEmit: true,
    jsx: JsxEmit.Preserve,
    target: ScriptTarget.ESNext,
    module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    resolveJsonModule: true,
    types: [],
  };
  const { program } = tsServers();
  const entries = workspaceEntries();
  const { resolverOf, dispose: disposeResolvers } = platformResolverFactory(options);
  const disposables = [];
  const programFor = platform => {
    const platformFiles = files.filter(file => platformOf(file) === platform);
    if (platformFiles.length === 0) return null;
    const moduleResolver = program.createModuleResolver(options, {
      resolveModuleName: (name, containingDirectory, mode) => {
        if (name.startsWith(".") || EXTERNAL_TYPES.has(name)) {
          const resolved = resolverOf(platform, containingDirectory).resolveModuleName(
            name,
            containingDirectory,
            mode,
          ).resolvedModule;
          return resolved && { resolvedFileName: resolved.resolvedFileName };
        }
        const entry = entries.get(name);
        return entry && { resolvedFileName: entry };
      },
    });
    const created = program.createProgram(platformFiles, options, { moduleResolver });
    disposables.push(created, moduleResolver);
    return created;
  };
  const programs = new Map(
    [null, "native", "web"].map(platform => [platform, programFor(platform)]),
  );
  const dispose = () => {
    disposables.forEach(disposable => disposable.dispose());
    disposeResolvers();
  };
  return { forFile: file => programs.get(platformOf(file)), dispose };
}

// Symbols of every identifier callee, fetched in one round trip to the tsc server.
function calleeSymbols(sf, checker) {
  const callees = [];
  const collect = node => {
    if (ts.isCallExpression(node) && node.arguments.length > 0 && ts.isIdentifier(node.expression))
      callees.push(node.expression);
    node.forEachChild(collect);
  };
  collect(sf);
  const symbols = callees.length > 0 ? checker.getSymbolAtLocation(callees) : [];
  return new Map(callees.map((callee, i) => [callee, symbols[i]]));
}

// Sites: { line, kind: "static" | "enumerated" | "unverifiable", keys: [{ key, contexts }] }
function extractKeys(file, programs) {
  if (!programs) {
    const own = createProgram([file]);
    try {
      return extractKeys(file, own);
    } finally {
      own.dispose();
    }
  }
  const program = programs.forFile(file);
  const sf = program?.getSourceFile(file);
  if (!sf) return [];
  const checker = program.getProject().checker;
  const symbols = calleeSymbols(sf, checker);
  const sites = [];
  const record = (node, expr, prefixes, call, plural, hookNs = null) => {
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart());
    const values = prefixes && resolveValues(expr, checker);
    if (!values || prefixes.length * values.length > MAX_COMBINATIONS) {
      sites.push({ line: line + 1, kind: "unverifiable", keys: [] });
      return;
    }
    const contexts = call ? contextOf(call, checker) : [];
    const keys = prefixes.flatMap(prefix =>
      values.map(v => {
        const { ns, key } = splitNamespace(v);
        return { key: (prefix ? `${prefix}.` : "") + key, contexts, plural, ns: ns ?? hookNs };
      }),
    );
    const kind = isStringLiteralNode(unwrap(expr)) || keys.length === 1 ? "static" : "enumerated";
    sites.push({ line: line + 1, kind, keys });
  };
  const visit = node => {
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const translator = translatorOf(node.expression, checker, symbols);
      if (translator) {
        record(
          node,
          node.arguments[0],
          translator.prefixes,
          node,
          hasCountOption(node),
          translator.ns,
        );
      }
    } else if (isTransI18nKey(node)) {
      const init = ts.isJsxExpression(node.initializer)
        ? node.initializer.expression
        : node.initializer;
      if (init) record(node, init, [""], null, hasCountAttribute(node));
    }
    node.forEachChild(visit);
  };
  visit(sf);
  return sites;
}

// An explicit namespace only resolves in the app whose default namespace it is.
function namespaceMatches(app, ns) {
  return ns === null || ns === APPS[app].namespace;
}

function keyExists(catalog, { key, contexts, plural }) {
  if (hasKey(catalog, key, { plural })) return true;
  return contexts.length > 0 && contexts.every(c => hasKey(catalog, `${key}_${c}`, { plural }));
}

function analyzeFiles(files, catalogs, consumers) {
  const programs = createProgram(files);
  try {
    return analyze(files, catalogs, consumers, programs);
  } finally {
    programs.dispose();
  }
}

function analyze(files, catalogs, consumers, programs) {
  const missing = [];
  const unverifiable = [];
  const stats = { static: 0, enumerated: 0, unverifiable: 0 };
  for (const file of files) {
    const apps = appsForFile(file, consumers);
    const rel = path.relative(ROOT, file);
    for (const { line, kind, keys } of extractKeys(file, programs)) {
      stats[kind]++;
      if (kind === "unverifiable") unverifiable.push({ file: rel, line });
      for (const k of keys) {
        const absentFrom = apps.filter(
          app => !namespaceMatches(app, k.ns) || !keyExists(catalogs[app], k),
        );
        if (absentFrom.length > 0) {
          missing.push({ file: rel, line, key: k.ns ? `${k.ns}:${k.key}` : k.key, absentFrom });
        }
      }
    }
  }
  return { missing, unverifiable, stats };
}

function findMissingKeys(files, catalogs, consumers) {
  return analyzeFiles(files, catalogs, consumers).missing;
}

function main() {
  const started = Date.now();
  const catalogs = Object.fromEntries(
    Object.entries(APPS).map(([app, { catalog }]) => [app, loadCatalog(catalog)]),
  );
  const files = SCANNED_LAYERS.flatMap(layer => [...walk(path.join(ROOT, layer))]);
  const analysis = analyzeFiles(files, catalogs, resolveConsumers());
  closeServers();
  const { missing, unverifiable, stats } = analysis;
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    `i18n keys: ${stats.static} static, ${stats.enumerated} type-enumerated, ${stats.unverifiable} unverifiable call sites (${seconds}s)`,
  );

  for (const u of unverifiable) console.log(`  unverifiable ${u.file}:${u.line}`);

  const failures = failureMessages({ missing, unverifiable });
  for (const line of failures) console.error(line);
  if (failures.length > 0) process.exitCode = 1;
}

function failureMessages({ missing, unverifiable }) {
  const lines = [];

  if (missing.length > 0) {
    lines.push(`Missing i18n keys (${missing.length}):`);
    for (const m of missing)
      lines.push(`  ${m.file}:${m.line}  "${m.key}"  missing in ${m.absentFrom.join(" + ")}`);
    const absentApps = new Set(missing.flatMap(m => m.absentFrom));
    lines.push(`\nAdd them to: ${[...absentApps].map(app => APPS[app].catalog).join(" and ")}`);
  }

  if (unverifiable.length > 0) {
    lines.push(
      `\nUnverifiable i18n key sites (${unverifiable.length}, listed above): use literal or literal-union keys.`,
    );
  }

  return lines;
}

if (require.main === module) main();

module.exports = {
  analyzeFiles,
  appsForFile,
  closeServers,
  createProgram,
  extractKeys,
  failureMessages,
  findMissingKeys,
  flatten,
  hasKey,
  consumersOf,
};
