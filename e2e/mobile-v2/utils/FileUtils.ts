import * as fs from "node:fs/promises";
import { sanitizeError } from "@ledgerhq/live-e2e-shared/index";
import { INTERVAL, TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { step } from "@wdio/allure-reporter";

export async function waitForFileToExist(
  filePath: string,
  timeout: number = TIMEOUT.small,
): Promise<boolean> {
  return await step(`Wait for file to exist ${filePath}`, async () => {
    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      try {
        await fs.access(filePath);
        return true;
      } catch {
        await new Promise(resolve => setTimeout(resolve, INTERVAL.instant));
      }
    }

    return false;
  });
}

export async function readFileAsString(filePath: string): Promise<string> {
  return await step(`Read file as string ${filePath}`, async () => {
    try {
      const base64Content = await fs.readFile(filePath, "utf8");
      const decodedContent = Buffer.from(base64Content, "base64").toString("utf8");
      return JSON.parse(decodedContent);
    } catch (error) {
      throw new Error(`Error reading or processing file at ${filePath}: ${sanitizeError(error)}`, {
        cause: error,
      });
    }
  });
}

export async function removeFileIfExists(filePath: string): Promise<void> {
  await step(`Remove file ${filePath}`, async () => {
    await fs.rm(filePath, { force: true });
  });
}
