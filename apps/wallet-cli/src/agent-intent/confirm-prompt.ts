import { createInterface } from "node:readline";
import { CliProcessExitError } from "../cli-process-exit-error";
import { isInteractive } from "../shared/ui";

/** Whether a person can answer a prompt: stdin and stderr are terminals and no AI agent runs us. */
export function canAskToConfirm(): boolean {
  return isInteractive() && process.stdin.isTTY === true;
}

/** Anything but y/yes is a no, and so is Ctrl+D. Ctrl+C throws CliProcessExitError(130). */
export async function askToConfirm(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise<boolean>((resolve, reject) => {
    rl.on("close", () => resolve(false));
    rl.once("SIGINT", () => {
      process.stderr.write("\n");
      reject(new CliProcessExitError(130));
      rl.close();
    });
    rl.question(question, answer => {
      resolve(/^y(es)?$/i.test(answer.trim()));
      rl.close();
    });
  });
}
