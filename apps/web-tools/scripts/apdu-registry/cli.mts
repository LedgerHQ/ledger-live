import { createNodeIo } from "./io.mts";
import { runCli } from "./runCli.mts";

process.exitCode = runCli(
  process.argv.slice(2),
  process.env,
  process.cwd(),
  createNodeIo(),
  console,
);
