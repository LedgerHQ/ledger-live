const SOURCE_FILE = /\.(?:[jt]sx|[mc]?ts)$/;
const DECLARATION_FILE = /\.d\.[mc]?ts$/;

export function isScannedFile(fileName: string): boolean {
  return SOURCE_FILE.test(fileName) && !DECLARATION_FILE.test(fileName);
}
