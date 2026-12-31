import { ScriptKind, type SourceFile } from "typescript/ast";
import { API, type Diagnostic, JsxEmit } from "typescript/sync";

// Since TypeScript 7 the parser runs in a native server: one per process, started on first use.
let api: API | undefined;

function server(): API {
  if (!api) {
    const started = new API({ cwd: process.cwd() });
    process.once("exit", () => started.close());
    api = started;
  }
  return api;
}

function scriptKindOf(fileName: string): ScriptKind {
  if (fileName.endsWith(".tsx")) return ScriptKind.TSX;
  if (fileName.endsWith(".jsx")) return ScriptKind.JSX;
  return ScriptKind.TS;
}

export function parse(fileName: string, source: string): SourceFile {
  const retained = server().createSourceFile(fileName, source, {
    scriptKind: scriptKindOf(fileName),
  });
  // The tree is already copied to this process; the lease only keeps it alive in the server.
  retained.dispose();
  return retained.sourceFile;
}

export function syntaxDiagnostics(source: string, fileName: string): readonly Diagnostic[] {
  const { diagnostics } = server().transpileModule(source, {
    fileName,
    reportDiagnostics: true,
    compilerOptions: { jsx: JsxEmit.Preserve },
  });
  return diagnostics ?? [];
}

export function hasSyntaxErrors(source: string, fileName: string): boolean {
  return syntaxDiagnostics(source, fileName).length > 0;
}
