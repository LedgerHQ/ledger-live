export class WorkspaceRootNotFoundError extends Error {
  override name = "WorkspaceRootNotFoundError";
  constructor(fromDir: string) {
    super(`No pnpm-workspace.yaml found in ${fromDir} or any parent directory`);
  }
}
