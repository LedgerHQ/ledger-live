import fs from "node:fs";

const IMPORT_STATEMENT = /^import\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["'];?/gm;
const TOP_LEVEL_DECLARATION =
  /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|type|interface|enum)\s+([\w$]+)/;
const CLASS_MEMBER =
  /^ {2}(?:public\s+|private\s+|protected\s+)?(?:static\s+)?(?:readonly\s+)?(?:async\s+)?(?:get\s+|set\s+)?([\w$]+)\s*[=(<:!?]/;
const DECORATOR_LINE = /^ {2}@/;
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;

const fileCache = new Map();

export function readSource(filePath) {
  let text = fileCache.get(filePath);
  if (text === undefined) {
    text = fs.readFileSync(filePath, "utf8");
    fileCache.set(filePath, text);
  }
  return text;
}

export function clearSourceCache() {
  fileCache.clear();
}

export function parseImports(text) {
  const imports = [];
  for (const [, typeOnly, clause, source] of text.matchAll(IMPORT_STATEMENT)) {
    if (typeOnly) continue;
    const bindings = [];
    const named = clause.match(/\{([\s\S]*)\}/);
    if (named) {
      for (const part of named[1].split(",")) {
        const cleaned = part.replace(/^\s*type\s+/, "").trim();
        if (!cleaned || part.trim().startsWith("type ")) continue;
        const [imported, local = imported] = cleaned.split(/\s+as\s+/).map(s => s.trim());
        bindings.push({ imported, local });
      }
    }
    const defaultPart = clause
      .replace(/\{[\s\S]*\}/, "")
      .replace(/,/g, "")
      .trim();
    if (defaultPart && !defaultPart.startsWith("*")) {
      bindings.push({ imported: "default", local: defaultPart });
    }
    imports.push({ source, bindings });
  }
  return imports;
}

export function splitIntoChunks(text) {
  const lines = text.split("\n");
  const chunks = [];
  let current = { name: null, kind: "header", start: 1, lines: [] };
  let pendingDecorators = [];
  let insideClass = false;

  const startChunk = (name, kind, lineNumber) => {
    chunks.push(current);
    const start = pendingDecorators.length ? lineNumber - pendingDecorators.length : lineNumber;
    current = { name, kind, start, lines: [...pendingDecorators] };
    pendingDecorators = [];
  };

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const topLevel = line.match(TOP_LEVEL_DECLARATION);
    if (topLevel) {
      current.lines.push(...pendingDecorators);
      pendingDecorators = [];
      startChunk(topLevel[1], "top", lineNumber);
      current.lines.push(line);
      insideClass = /\bclass\s/.test(line);
      return;
    }
    if (!insideClass) {
      current.lines.push(line);
      return;
    }
    if (DECORATOR_LINE.test(line)) {
      pendingDecorators.push(line);
      return;
    }
    const member = line.match(CLASS_MEMBER);
    if (member && !/^ {2}(?:if|for|while|switch|return|await|try|catch)\b/.test(line)) {
      startChunk(member[1], "member", lineNumber);
      current.lines.push(line);
      return;
    }
    current.lines.push(...pendingDecorators, line);
    pendingDecorators = [];
  });
  current.lines.push(...pendingDecorators);
  chunks.push(current);

  return chunks
    .filter(chunk => chunk.lines.length > 0)
    .map(chunk => ({
      name: chunk.name,
      kind: chunk.kind,
      start: chunk.start,
      end: chunk.start + chunk.lines.length - 1,
      text: chunk.lines.join("\n"),
    }));
}

export function chunkNameAtLine(chunks, lineNumber) {
  const chunk = chunks.find(c => lineNumber >= c.start && lineNumber <= c.end);
  return chunk ? chunk.name : null;
}

export function identifiersIn(text) {
  return new Set(text.match(IDENTIFIER) ?? []);
}

export function parsePageRegistry(registryPath, resolveSource) {
  const text = readSource(registryPath);
  const classToFile = new Map();
  for (const { source, bindings } of parseImports(text)) {
    const target = resolveSource(registryPath, source);
    if (!target) continue;
    for (const { local } of bindings) classToFile.set(local, target);
  }
  const instanceToClass = new Map();
  for (const [, instance, className] of text.matchAll(
    /([\w$]+)\s*=\s*(?:[\w$]+\.)?(?:lazyInit|LAZY_INIT)\(\s*([\w$]+)\s*\)/g,
  )) {
    instanceToClass.set(instance, className);
  }
  const pages = new Map();
  for (const [, getter, instance] of text.matchAll(
    /get\s+([\w$]+)\s*\(\)\s*(?::\s*[\w$<>]+\s*)?\{\s*return\s+this\.([\w$]+)\(\)/g,
  )) {
    const file = classToFile.get(instanceToClass.get(instance));
    if (file) pages.set(getter, file);
  }
  return pages;
}

export function stripLineComments(text) {
  return text
    .split("\n")
    .filter(line => !/^\s*(\/\/|\*|\/\*)/.test(line))
    .join("\n");
}
