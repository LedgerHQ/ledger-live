#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  changedLineRanges,
  changedPathsSince,
  deletedAndRenamedSpecs,
  fileAtCommit,
  git,
  headSha,
  isAncestorOfHead,
  uncommittedPaths,
} from "./git.mjs";
import { parseReport } from "./report.mjs";
import {
  chunkNameAtLine,
  clearSourceCache,
  identifiersIn,
  parseImports,
  parsePageRegistry,
  readSource,
  splitIntoChunks,
  stripLineComments,
} from "./source.mjs";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

export const SUITES = Object.freeze({
  detox: {
    label: "Detox",
    registry: "page/index.ts",
    pageAccessor: "app",
    alias: "@e2e/",
    scopeDirs: ["specs", "utils"],
    initCall: /\bapp\.init\s*\(/,
  },
  wdio: {
    label: "WDIO",
    registry: "pages/pages.ts",
    pageAccessor: "pages",
    alias: "@e2e-mobile/",
    scopeDirs: ["specs", "flows"],
    initCall: /\bInitializationManager\.initialize\s*\(/,
  },
});

export const DEFAULT_USERDATA = "skip-onboarding";
const SPECS_DIR = "specs";
const USERDATA_DIR = "userdata";
const RESOLVABLE_EXTENSIONS = [".ts", ".tsx", "/index.ts"];
const ASSERTION_CALL =
  /\bawait\s+(?:[\w$]+(?:\(\))?\.)*((?:expect|verify|check|assert|waitFor)[\w$]*)\s*\(/g;
const BARE_EXPECT = /(?<!await\s)(?<![\w$.])expect\s*\(/g;
const TEST_TITLE =
  /\b(it|test|[\w$]*[dD]escribe[\w$]*)(?:\.(?:skip|only))?\s*\(\s*(["'`])((?:\\.|(?!\2)[^\\])*)\2/g;
const TMS_ID = /B2CQA-\d+/g;
const IMPORT_LINES = /^import[\s\S]*?from\s+["'][^"']+["'];?$/gm;
const TAG_LITERAL = /["'`](@[\w-]+)["'`]/g;
const USERDATA_LITERAL = /(?:userdata:\s*|loadConfig\(\s*)["'`]([\w-]+)["'`]/g;
const USERDATA_EXPRESSION = /userdata:\s*([^,}\n]+)/g;
const PASS_THROUGH_USERDATA = /^(?:[\w$]+\.)?userdata$/;
const CONDITIONS = [
  { pattern: /\b(describeIf[\w$]*)\s*\(/g, token: match => `device gate ${match[1]}` },
  {
    pattern: /\b(?:it|test|describe)\.skip\s*\(|\bx(?:it|describe)\s*\(/g,
    token: () => "skipped test",
  },
  { pattern: /\$KnownFailure\b/g, token: () => "known failure" },
  {
    pattern: /\bisIos\s*\(\)|getPlatform\(\)\s*===\s*["']ios["']|\bdriver\.isIOS\b/g,
    token: () => "[iOS] platform branch",
  },
  {
    pattern: /\bisAndroid\s*\(\)|getPlatform\(\)\s*===\s*["']android["']|\bdriver\.isAndroid\b/g,
    token: () => "[Android] platform branch",
  },
];

const EQUIVALENCES_FILE = path.join(currentDir, "equivalences.json");

export function loadEquivalences(file = EQUIVALENCES_FILE) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function walkSpecs(dir, base = dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap(entry => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return walkSpecs(full, base);
      return entry.name.endsWith(".spec.ts")
        ? [path.relative(base, full).split(path.sep).join("/")]
        : [];
    })
    .sort();
}

function makeResolver(suiteRoot, alias) {
  return (fromFile, source) => {
    let target;
    if (source.startsWith(".")) target = path.resolve(path.dirname(fromFile), source);
    else if (source.startsWith(alias)) target = path.join(suiteRoot, source.slice(alias.length));
    else return undefined;
    if (/\.tsx?$/.test(target) && fs.existsSync(target)) return target;
    return RESOLVABLE_EXTENSIONS.map(ext => target + ext).find(candidate =>
      fs.existsSync(candidate),
    );
  };
}

function createSuite(name, repoRoot, relativeRoot) {
  const config = SUITES[name];
  const root = path.join(repoRoot, relativeRoot);
  const resolve = makeResolver(root, config.alias);
  const registryPath = path.join(root, config.registry);
  const pages = fs.existsSync(registryPath) ? parsePageRegistry(registryPath, resolve) : new Map();
  return {
    ...config,
    name,
    root,
    relativeRoot,
    resolve,
    registryPath,
    pages,
    pageFiles: new Set(pages.values()),
    specs: walkSpecs(path.join(root, SPECS_DIR)),
  };
}

const chunkCache = new Map();
function chunksOf(file) {
  let chunks = chunkCache.get(file);
  if (!chunks) {
    chunks = splitIntoChunks(readSource(file));
    chunkCache.set(file, chunks);
  }
  return chunks;
}

const importCache = new Map();
function importsOf(file, suite) {
  let bindings = importCache.get(file);
  if (!bindings) {
    bindings = new Map();
    for (const { source, bindings: names } of parseImports(readSource(file))) {
      const target = suite.resolve(file, source);
      if (!target || target === suite.registryPath || target.endsWith(".spec.ts")) continue;
      for (const { imported, local } of names) bindings.set(local, { target, imported });
    }
    importCache.set(file, bindings);
  }
  return bindings;
}

export function buildClosure(specPath, suite) {
  const included = new Map([[specPath, new Set(["*"])]]);
  const queue = [{ file: specPath, text: readSource(specPath) }];
  const pageMembers = new Map();
  const pagesUsed = new Set();

  const include = (file, name) => {
    const chunk = chunksOf(file).find(c => c.name === name && c.kind !== "header");
    if (!chunk) return false;
    const names = included.get(file) ?? new Set();
    if (names.has("*") || names.has(name)) return true;
    names.add(name);
    included.set(file, names);
    queue.push({ file, text: chunk.text });
    return true;
  };

  while (queue.length) {
    const { file, text } = queue.shift();
    const code = stripLineComments(text);
    const tokens = identifiersIn(code);
    for (const chunk of chunksOf(file)) {
      if (chunk.kind === "top" && tokens.has(chunk.name)) include(file, chunk.name);
    }
    for (const [, member] of code.matchAll(/\bthis\.([\w$]+)/g)) include(file, member);
    for (const [local, { target, imported }] of importsOf(file, suite)) {
      if (!tokens.has(local)) continue;
      if (imported === "default") {
        const exported = chunksOf(target).find(c => /^export\s+default\b/.test(c.text));
        if (exported?.name) include(target, exported.name);
      } else {
        include(target, imported);
      }
      for (const [, member] of code.matchAll(new RegExp(`\\b${local}\\.([\\w$]+)`, "g"))) {
        include(target, member);
      }
    }
    const accessor = new RegExp(`\\b${suite.pageAccessor}\\.([\\w$]+)\\.([\\w$]+)`, "g");
    for (const [, page, member] of code.matchAll(accessor)) {
      pagesUsed.add(page);
      const pageFile = suite.pages.get(page);
      if (!pageFile) continue;
      if (include(pageFile, member)) {
        const members = pageMembers.get(pageFile) ?? new Set();
        members.add(member);
        pageMembers.set(pageFile, members);
      }
    }
  }

  const texts = { scope: [], support: [], page: [] };
  const scopeRoots = suite.scopeDirs.map(dir => path.join(suite.root, dir) + path.sep);
  for (const [file, names] of included) {
    const chunkTexts = names.has("*")
      ? [readSource(file)]
      : chunksOf(file)
          .filter(c => names.has(c.name))
          .map(c => c.text);
    const kind = suite.pageFiles.has(file)
      ? "page"
      : scopeRoots.some(root => file.startsWith(root))
        ? "scope"
        : "support";
    texts[kind].push(...chunkTexts);
  }
  const code = parts => stripLineComments(parts.join("\n")).replace(IMPORT_LINES, "");
  return {
    included,
    pagesUsed,
    scopeText: code(texts.scope),
    setupText: code([...texts.scope, ...texts.support]),
  };
}

function countBy(values) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts;
}

function multisetDifference(left, right) {
  const missing = [];
  for (const [value, count] of left) {
    const delta = count - (right.get(value) ?? 0);
    if (delta > 0) missing.push(delta > 1 ? `${value} (×${delta})` : value);
  }
  return missing.sort();
}

export function extractFacts(closure, suite, renames = {}) {
  const text = closure.scopeText;
  const assertions = [...text.matchAll(ASSERTION_CALL)].map(m => renames[m[1]] ?? m[1]);
  assertions.push(...[...text.matchAll(BARE_EXPECT)].map(() => "expect"));
  const conditions = CONDITIONS.flatMap(({ pattern, token }) =>
    [...text.matchAll(pattern)].map(token),
  );
  const titles = [...text.matchAll(TEST_TITLE)].map(
    ([, call, , title]) => `${/describe/i.test(call) ? "describe" : "test"}: ${title}`,
  );

  const setup = closure.setupText;
  const userdata = new Set([...setup.matchAll(USERDATA_LITERAL)].map(m => m[1]));
  const dynamicUserdata = [];
  for (const [, expression] of setup.matchAll(USERDATA_EXPRESSION)) {
    const trimmed = expression.trim();
    if (/^["'`]/.test(trimmed) || PASS_THROUGH_USERDATA.test(trimmed)) continue;
    dynamicUserdata.push(trimmed);
  }
  if (userdata.size === 0 && suite.initCall.test(setup)) userdata.add(DEFAULT_USERDATA);

  return {
    assertions: countBy(assertions),
    conditions: countBy(conditions),
    titles: new Set(titles),
    tms: new Set(text.match(TMS_ID) ?? []),
    tags: new Set([...text.matchAll(TAG_LITERAL)].map(m => m[1])),
    userdata,
    dynamicUserdata,
  };
}

function setDifference(left, right) {
  return [...left].filter(value => !right.has(value)).sort();
}

export function compareScope(detox, wdio) {
  const candidates = [];
  const add = (label, values) => {
    if (values.length) candidates.push(`${label}: ${values.join(", ")}`);
  };
  add("Assertion missing in WDIO", multisetDifference(detox.assertions, wdio.assertions));
  add("Assertion only in WDIO", multisetDifference(wdio.assertions, detox.assertions));
  add("Condition missing in WDIO", multisetDifference(detox.conditions, wdio.conditions));
  add("Condition only in WDIO", multisetDifference(wdio.conditions, detox.conditions));
  add("Test title missing in WDIO", setDifference(detox.titles, wdio.titles));
  add("Test title only in WDIO", setDifference(wdio.titles, detox.titles));
  add("TMS id missing in WDIO", setDifference(detox.tms, wdio.tms));
  add("TMS id only in WDIO", setDifference(wdio.tms, detox.tms));
  add("Tag missing in WDIO", setDifference(detox.tags, wdio.tags));
  add("Tag only in WDIO", setDifference(wdio.tags, detox.tags));
  return candidates;
}

function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, sortKeysDeep(value[key])]),
    );
  }
  return value;
}

export function jsonDifferences(left, right, prefix = "", limit = 5, found = []) {
  if (found.length >= limit) return found;
  const isObject = v => v && typeof v === "object" && !Array.isArray(v);
  if (isObject(left) && isObject(right)) {
    for (const key of [...new Set([...Object.keys(left), ...Object.keys(right)])].sort()) {
      jsonDifferences(left[key], right[key], prefix ? `${prefix}.${key}` : key, limit, found);
      if (found.length >= limit) break;
    }
  } else if (JSON.stringify(sortKeysDeep(left)) !== JSON.stringify(sortKeysDeep(right))) {
    found.push(prefix || "(root)");
  }
  return found;
}

function compareUserdataSelection(detoxFacts, wdioFacts) {
  if (detoxFacts.dynamicUserdata.length || wdioFacts.dynamicUserdata.length) return [];
  return [
    ...setDifference(detoxFacts.userdata, wdioFacts.userdata).map(
      name => `Detox loads userdata ${name}.json and WDIO does not`,
    ),
    ...setDifference(wdioFacts.userdata, detoxFacts.userdata).map(
      name => `WDIO loads userdata ${name}.json and Detox does not`,
    ),
  ];
}

function compareUserdata(names, detoxSuite, wdioSuite) {
  const findings = [];
  for (const name of [...names].sort()) {
    const detoxFile = path.join(detoxSuite.root, USERDATA_DIR, `${name}.json`);
    const wdioFile = path.join(wdioSuite.root, USERDATA_DIR, `${name}.json`);
    if (!fs.existsSync(detoxFile)) continue;
    if (!fs.existsSync(wdioFile)) {
      findings.push(`userdata ${name}.json is missing from WDIO`);
      continue;
    }
    const differences = jsonDifferences(
      JSON.parse(fs.readFileSync(detoxFile, "utf8")),
      JSON.parse(fs.readFileSync(wdioFile, "utf8")),
    );
    if (differences.length) {
      findings.push(`userdata ${name}.json is stale: differs at ${differences.join(", ")}`);
    }
  }
  return findings;
}

function changedChunkNames(repoRoot, baselineSha, relativeFile) {
  const absolute = path.join(repoRoot, relativeFile);
  const currentChunks = fs.existsSync(absolute) ? chunksOf(absolute) : [];
  const previousText = fileAtCommit(repoRoot, baselineSha, relativeFile);
  const previousChunks = previousText === null ? [] : splitIntoChunks(previousText);
  const names = new Set();
  let headerBehaviourChanged = false;
  for (const range of changedLineRanges(repoRoot, baselineSha, relativeFile)) {
    const touched = [];
    for (let line = range.newStart; line < range.newStart + Math.max(range.newCount, 1); line++) {
      touched.push(chunkNameAtLine(currentChunks, line));
    }
    for (let line = range.oldStart; line < range.oldStart + range.oldCount; line++) {
      touched.push(chunkNameAtLine(previousChunks, line));
    }
    for (const name of touched) if (name) names.add(name);
    if (touched.includes(null) && range.lines.some(line => line.trim())) {
      headerBehaviourChanged = true;
    }
  }
  return { names, headerBehaviourChanged };
}

function touchedFiles(closure, suite, context) {
  if (!context.baselineSha) return [];
  const touched = [];
  for (const [file, names] of closure.included) {
    const relative = path.relative(context.repoRoot, file).split(path.sep).join("/");
    if (!context.changedPaths.has(relative)) continue;
    const display = path.relative(suite.root, file).split(path.sep).join("/");
    if (names.has("*")) {
      touched.push(display);
      continue;
    }
    const changed = changedChunkNames(context.repoRoot, context.baselineSha, relative);
    const members = [...changed.names].filter(name => names.has(name)).sort();
    if (members.length) touched.push(`${display} (${members.join(", ")})`);
    else if (changed.headerBehaviourChanged) touched.push(`${display} (module scope)`);
  }
  return touched;
}

function changedPages(suite, context) {
  const relative = `${suite.relativeRoot}/${suite.registry}`;
  if (!context.baselineSha || !context.changedPaths.has(relative)) return new Set();
  const previousText = fileAtCommit(context.repoRoot, context.baselineSha, relative);
  const previous =
    previousText === null
      ? new Map()
      : parsePageRegistry(suite.registryPath, suite.resolve, previousText);
  const getters = new Set([...previous.keys(), ...suite.pages.keys()]);
  return new Set([...getters].filter(getter => previous.get(getter) !== suite.pages.get(getter)));
}

function touchedRegistry(closure, suite, context) {
  const pages = [...closure.pagesUsed].filter(page => context.changedPages[suite.name].has(page));
  return pages.length ? [`${suite.registry} (${pages.sort().join(", ")})`] : [];
}

function touchedUserdata(names, suite, context) {
  if (!context.baselineSha) return [];
  return [...names]
    .map(name => `${USERDATA_DIR}/${name}.json`)
    .filter(file => context.changedPaths.has(`${suite.relativeRoot}/${file}`));
}

function pairSpecs(detoxSpecs, wdioSpecs) {
  const pairs = [];
  const unpairedDetox = new Set(detoxSpecs);
  const unpairedWdio = new Set(wdioSpecs);
  for (const spec of detoxSpecs) {
    if (unpairedWdio.has(spec)) {
      pairs.push({ detox: spec, wdio: spec });
      unpairedDetox.delete(spec);
      unpairedWdio.delete(spec);
    }
  }
  const ambiguous = new Map();
  for (const wdioSpec of unpairedWdio) {
    const matches = [...unpairedDetox].filter(
      spec => path.posix.basename(spec) === path.posix.basename(wdioSpec),
    );
    if (matches.length === 1) {
      pairs.push({ detox: matches[0], wdio: wdioSpec });
      unpairedDetox.delete(matches[0]);
      unpairedWdio.delete(wdioSpec);
    } else if (matches.length > 1) {
      ambiguous.set(wdioSpec, matches);
    }
  }
  return { pairs, unpairedDetox, unpairedWdio, ambiguous };
}

function area(spec) {
  const directory = path.posix.dirname(spec);
  return directory === "." ? "(root)" : directory;
}

function resolveMode({ full, previous, repoRoot, equivalencesFile }) {
  if (!previous) return { mode: "full", reason: "no previous report", baselineSha: null };
  if (!previous.baselineSha) {
    return { mode: "full", reason: "previous report has no recorded commit", baselineSha: null };
  }
  if (!isAncestorOfHead(repoRoot, previous.baselineSha)) {
    return {
      mode: "full",
      reason: `recorded commit ${previous.baselineSha.slice(0, 10)} is not in the current history`,
      baselineSha: null,
    };
  }
  if (full) return { mode: "full", reason: "--full requested", baselineSha: previous.baselineSha };
  if (previous.uncommitted) {
    return {
      mode: "full",
      reason: "previous report was made with uncommitted changes",
      baselineSha: previous.baselineSha,
    };
  }
  const equivalences = path.relative(repoRoot, equivalencesFile).split(path.sep).join("/");
  if (
    !equivalences.startsWith("..") &&
    changedPathsSince(repoRoot, previous.baselineSha, [equivalences]).size
  ) {
    return {
      mode: "full",
      reason: "equivalences.json changed",
      baselineSha: previous.baselineSha,
    };
  }
  return {
    mode: "narrowed",
    reason: `changes since ${previous.baselineSha.slice(0, 10)}`,
    baselineSha: previous.baselineSha,
  };
}

export function collect({
  repoRoot,
  detoxRoot = "e2e/mobile",
  wdioRoot = "e2e/mobile-v2",
  reportPath = `${wdioRoot}/MIGRATION.md`,
  full = false,
  now = new Date(),
  equivalencesFile = EQUIVALENCES_FILE,
  equivalences = loadEquivalences(equivalencesFile),
}) {
  clearSourceCache();
  chunkCache.clear();
  importCache.clear();

  const detox = createSuite("detox", repoRoot, detoxRoot);
  const wdio = createSuite("wdio", repoRoot, wdioRoot);
  const reportFile = path.join(repoRoot, reportPath);
  const previous = fs.existsSync(reportFile)
    ? parseReport(fs.readFileSync(reportFile, "utf8"))
    : null;
  const { mode, reason, baselineSha } = resolveMode({ full, previous, repoRoot, equivalencesFile });
  const context = {
    repoRoot,
    baselineSha,
    changedPaths: baselineSha
      ? changedPathsSince(repoRoot, baselineSha, [detoxRoot, wdioRoot])
      : new Set(),
  };
  context.changedPages = { detox: changedPages(detox, context), wdio: changedPages(wdio, context) };
  const previousRows = new Map((previous?.rows ?? []).map(row => [row.key, row]));
  const renames = equivalences.assertionRenames ?? {};

  const rows = [];
  const usedWdioUserdata = new Set();
  const dynamicUserdata = [];
  const { pairs, unpairedDetox, unpairedWdio, ambiguous } = pairSpecs(detox.specs, wdio.specs);

  for (const { detox: detoxSpec, wdio: wdioSpec } of pairs) {
    const detoxClosure = buildClosure(path.join(detox.root, SPECS_DIR, detoxSpec), detox);
    const wdioClosure = buildClosure(path.join(wdio.root, SPECS_DIR, wdioSpec), wdio);
    const detoxFacts = extractFacts(detoxClosure, detox, renames);
    const wdioFacts = extractFacts(wdioClosure, wdio);
    for (const name of wdioFacts.userdata) usedWdioUserdata.add(name);
    for (const expression of [...detoxFacts.dynamicUserdata, ...wdioFacts.dynamicUserdata]) {
      dynamicUserdata.push(`${detoxSpec}: userdata: ${expression}`);
    }

    const detoxTouched = [
      ...touchedRegistry(detoxClosure, detox, context),
      ...touchedFiles(detoxClosure, detox, context),
      ...touchedUserdata(detoxFacts.userdata, detox, context),
    ];
    const wdioTouched = [
      ...touchedRegistry(wdioClosure, wdio, context),
      ...touchedFiles(wdioClosure, wdio, context),
      ...touchedUserdata(wdioFacts.userdata, wdio, context),
    ];
    const previousRow = previousRows.get(detoxSpec);
    const carryOver =
      mode === "narrowed" && previousRow && !detoxTouched.length && !wdioTouched.length;

    const files = closure =>
      [...closure.included].map(([file, names]) => ({
        file: path.relative(repoRoot, file).split(path.sep).join("/"),
        members: names.has("*") ? "*" : [...names].sort(),
      }));

    const base = {
      key: detoxSpec,
      detoxSpec,
      wdioSpec,
      area: area(detoxSpec),
      tms: [...detoxFacts.tms].sort(),
    };

    if (carryOver) {
      rows.push({
        ...base,
        status: previousRow.status,
        needsReview: false,
        carried: true,
        deterministic: [],
        candidates: [],
        findings: previousRow.findings,
      });
      continue;
    }

    const deterministic = [
      ...compareUserdataSelection(detoxFacts, wdioFacts),
      ...compareUserdata(new Set([...detoxFacts.userdata, ...wdioFacts.userdata]), detox, wdio),
    ];
    const candidates = compareScope(detoxFacts, wdioFacts);
    if (detoxTouched.length && !wdioTouched.length) {
      candidates.push(
        `Detox changed since ${baselineSha.slice(0, 10)} and WDIO did not: ${detoxTouched.join("; ")}`,
      );
    }
    const status = deterministic.length || candidates.length ? "out of sync" : "in sync";

    rows.push({
      ...base,
      status,
      needsReview: true,
      carried: false,
      deterministic,
      candidates,
      findings: [],
      review: {
        detoxFiles: files(detoxClosure),
        wdioFiles: files(wdioClosure),
        detoxChanged: detoxTouched,
        wdioChanged: wdioTouched,
      },
    });
  }

  for (const detoxSpec of unpairedDetox) {
    rows.push({
      key: detoxSpec,
      detoxSpec,
      wdioSpec: null,
      area: area(detoxSpec),
      tms: [
        ...new Set(readSource(path.join(detox.root, SPECS_DIR, detoxSpec)).match(TMS_ID) ?? []),
      ].sort(),
      status: "pending",
      needsReview: false,
      carried: false,
      deterministic: [],
      candidates: [],
      findings: [],
    });
  }

  const history = unpairedWdio.size
    ? deletedAndRenamedSpecs(repoRoot, `${detoxRoot}/${SPECS_DIR}`)
    : null;
  const detoxSpecsPrefix = `${detoxRoot}/${SPECS_DIR}/`;
  const historyMatch = (paths, wdioSpec) =>
    [...paths].find(
      p =>
        p === `${detoxSpecsPrefix}${wdioSpec}` ||
        (p.startsWith(detoxSpecsPrefix) &&
          path.posix.basename(p) === path.posix.basename(wdioSpec)),
    );

  for (const wdioSpec of unpairedWdio) {
    const wdioText = readSource(path.join(wdio.root, SPECS_DIR, wdioSpec));
    const tms = [...new Set(wdioText.match(TMS_ID) ?? [])].sort();
    const wdioDisplay = `${wdioRoot}/${SPECS_DIR}/${wdioSpec}`;
    const renamedFrom = historyMatch(history.renamed.keys(), wdioSpec);
    const deletedPath = historyMatch(history.deleted, wdioSpec);
    const base = {
      wdioSpec,
      tms,
      needsReview: false,
      carried: false,
      candidates: [],
      findings: [],
    };
    if (ambiguous.has(wdioSpec)) {
      rows.push({
        ...base,
        key: wdioSpec,
        detoxSpec: null,
        area: area(wdioSpec),
        status: "out of sync",
        deterministic: [
          `No unique Detox original: the file name matches ${ambiguous.get(wdioSpec).join(", ")}`,
        ],
      });
    } else if (renamedFrom) {
      const renamedTo = history.renamed.get(renamedFrom).slice(detoxSpecsPrefix.length);
      rows.push({
        ...base,
        key: wdioSpec,
        detoxSpec: null,
        area: area(wdioSpec),
        status: "out of sync",
        deterministic: [
          `Detox renamed ${renamedFrom.slice(detoxSpecsPrefix.length)} to ${renamedTo}: rename the WDIO copy`,
        ],
      });
    } else if (deletedPath) {
      const detoxSpec = deletedPath.slice(detoxSpecsPrefix.length);
      rows.push({
        ...base,
        key: detoxSpec,
        detoxSpec,
        area: area(detoxSpec),
        status: "out of sync",
        deterministic: [`Detox spec deleted: delete ${wdioDisplay}`],
      });
    } else {
      rows.push({
        ...base,
        key: wdioSpec,
        detoxSpec: null,
        area: area(wdioSpec),
        status: "out of sync",
        deterministic: ["No Detox original: a new WDIO-only spec, or a rename the pairing missed"],
      });
    }
  }

  rows.sort((a, b) => a.area.localeCompare(b.area) || a.key.localeCompare(b.key));

  const wdioUserdataDir = path.join(wdio.root, USERDATA_DIR);
  const unusedWdioUserdata = fs.existsSync(wdioUserdataDir)
    ? fs
        .readdirSync(wdioUserdataDir)
        .filter(
          file => file.endsWith(".json") && !usedWdioUserdata.has(file.replace(/\.json$/, "")),
        )
        .sort()
    : [];

  const relativeReport = path.relative(repoRoot, reportFile).split(path.sep).join("/");
  return {
    meta: {
      generatedAt: now.toISOString(),
      sha: headSha(repoRoot),
      uncommitted: uncommittedPaths(repoRoot, [detoxRoot, wdioRoot], [relativeReport]),
      mode,
      modeReason: reason,
      baselineSha,
      detoxRoot,
      wdioRoot,
      reportPath: relativeReport,
    },
    rows,
    notes: { unusedWdioUserdata, dynamicUserdata: [...new Set(dynamicUserdata)].sort() },
  };
}

function parseArguments(argv) {
  const options = { full: false };
  for (let i = 0; i < argv.length; i++) {
    const argument = argv[i];
    if (argument === "--full") options.full = true;
    else if (argument === "--repo") options.repoRoot = argv[++i];
    else if (argument === "--detox") options.detoxRoot = argv[++i];
    else if (argument === "--wdio") options.wdioRoot = argv[++i];
    else if (argument === "--report") options.reportPath = argv[++i];
    else if (argument === "--out") options.out = argv[++i];
    else throw new Error(`Unknown argument: ${argument}`);
  }
  return options;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { out, ...options } = parseArguments(process.argv.slice(2));
  options.repoRoot ??= git(process.cwd(), ["rev-parse", "--show-toplevel"]);
  const result = JSON.stringify(collect(options), null, 2);
  if (out) fs.writeFileSync(out, `${result}\n`);
  else process.stdout.write(`${result}\n`);
}
