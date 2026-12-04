const SOURCE_FILE = /\.(?:[jt]sx|[mc]?ts)$/;
const DECLARATION_FILE = /\.d\.[mc]?ts$/;

/** Whether the engine scans a file: `.tsx`, `.jsx`, `.ts`, `.mts` and `.cts`, but no declaration file. */
export function isScannedFile(fileName: string): boolean {
  return SOURCE_FILE.test(fileName) && !DECLARATION_FILE.test(fileName);
}
