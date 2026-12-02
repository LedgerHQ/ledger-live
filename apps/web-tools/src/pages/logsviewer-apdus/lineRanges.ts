import type { LineRange } from "./types";

const WHITESPACE = new Set([" ", "\t", "\r"]);
const OPENERS = new Set(["{", "["]);
const CLOSERS = new Set(["}", "]"]);

type Scan = {
  line: number;
  depth: number;
  inString: boolean;
  escaped: boolean;
  rootIsObject: boolean | undefined;
  elementsDepth: number | undefined;
  current: LineRange | undefined;
  ranges: LineRange[];
};

function isJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

function closeElement(scan: Scan): void {
  if (scan.current) scan.ranges.push(scan.current);
  scan.current = undefined;
}

function markElement(scan: Scan): void {
  if (scan.elementsDepth === undefined) return;
  scan.current ??= { from: scan.line, to: scan.line };
  scan.current.to = scan.line;
}

function scanString(scan: Scan, char: string): void {
  markElement(scan);
  if (scan.escaped) scan.escaped = false;
  else if (char === "\\") scan.escaped = true;
  else if (char === '"') scan.inString = false;
}

function scanOpener(scan: Scan, char: string): void {
  if (scan.rootIsObject === undefined) scan.rootIsObject = char === "{";
  const wantedDepth = scan.rootIsObject ? 2 : 1;
  if (char === "[" && scan.elementsDepth === undefined && scan.depth + 1 === wantedDepth) {
    scan.depth += 1;
    scan.elementsDepth = scan.depth;
    return;
  }
  markElement(scan);
  scan.depth += 1;
}

function scanCloser(scan: Scan): boolean {
  if (scan.elementsDepth !== undefined && scan.depth === scan.elementsDepth) {
    closeElement(scan);
    return true;
  }
  markElement(scan);
  scan.depth -= 1;
  return false;
}

function scanToken(scan: Scan, char: string): boolean {
  if (OPENERS.has(char)) {
    scanOpener(scan, char);
    return false;
  }
  if (CLOSERS.has(char)) return scanCloser(scan);
  if (char === "," && scan.depth === scan.elementsDepth) {
    closeElement(scan);
    return false;
  }
  if (char === '"') scan.inString = true;
  markElement(scan);
  return false;
}

function locateInDocument(text: string): LineRange[] {
  const scan: Scan = {
    line: 1,
    depth: 0,
    inString: false,
    escaped: false,
    rootIsObject: undefined,
    elementsDepth: undefined,
    current: undefined,
    ranges: [],
  };
  for (const char of text) {
    if (char === "\n") scan.line += 1;
    else if (scan.inString) scanString(scan, char);
    else if (!WHITESPACE.has(char) && scanToken(scan, char)) break;
  }
  return scan.ranges;
}

function locateInLines(text: string): LineRange[] {
  return text.split(/\n/g).flatMap((line, offset) => {
    const trimmed = line.trim();
    return trimmed !== "" && isJson(trimmed) ? [{ from: offset + 1, to: offset + 1 }] : [];
  });
}

export function locateEntryLines(text: string, entryCount: number): LineRange[] {
  const ranges = isJson(text) ? locateInDocument(text) : locateInLines(text);
  return ranges.length === entryCount ? ranges : [];
}
