import { afterEach, describe, expect, it } from "bun:test";
import { PassThrough } from "node:stream";
import { CliProcessExitError } from "../cli-process-exit-error";
import { pipedStdin, withStdin } from "../testing/fake-stdin";
import { askToConfirm } from "./confirm-prompt";

const stderrWrite = process.stderr.write.bind(process.stderr);

/** Runs `askToConfirm` with `input` fed to stdin and the prompt on stderr silenced. */
function answerWith(input: string, question = "Cancel? [y/N] "): Promise<boolean> {
  process.stderr.write = (() => true) as typeof process.stderr.write;
  return withStdin(pipedStdin(input), () => askToConfirm(question));
}

describe("askToConfirm", () => {
  afterEach(() => {
    process.stderr.write = stderrWrite;
  });

  it.each(["y\n", "Yes\n", " YES \n"])("accepts %j", async input => {
    expect(await answerWith(input)).toBe(true);
  });

  it.each(["\n", "n\n", "no\n", "yep\n"])("declines %j", async input => {
    expect(await answerWith(input)).toBe(false);
  });

  it("declines when stdin closes without an answer (Ctrl+D)", async () => {
    expect(await answerWith("")).toBe(false);
  });

  it("exits 130 on Ctrl+C at a terminal", async () => {
    const stdin = new PassThrough();
    process.stderr.write = (() => true) as typeof process.stderr.write;
    const stderrIsTTY = Object.getOwnPropertyDescriptor(process.stderr, "isTTY");
    // readline only turns Ctrl+C into SIGINT when its output is a terminal.
    Object.defineProperty(process.stderr, "isTTY", { value: true, configurable: true });
    try {
      await withStdin(stdin, async () => {
        const answer = askToConfirm("Cancel? [y/N] ");
        stdin.write("\x03");

        await expect(answer).rejects.toEqual(new CliProcessExitError(130));
      });
    } finally {
      if (stderrIsTTY) Object.defineProperty(process.stderr, "isTTY", stderrIsTTY);
      else delete (process.stderr as { isTTY?: boolean }).isTTY;
    }
  });
});
