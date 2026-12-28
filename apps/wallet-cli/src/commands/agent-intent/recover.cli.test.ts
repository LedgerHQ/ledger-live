/** Spawned, unlike the other CLI tests, so a real signal reaches every listener the CLI installs. */

import { createSoftwareAgentIdentity } from "@ledgerhq/agent-intent-sdk";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type AddressInfo, type Server, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { saveAgentIntentKeyFile } from "../../key-ring/agent-intent-key-file";
import { writeSessionIn } from "../../testing/session-fixture";
import { pointStateHomeAt, stateHomeEnv } from "../../testing/state-home";

const ROOT = path.resolve(import.meta.dir, "../../..");

/** Accepts connections and never answers, so the relay stays pending and nothing leaves the host. */
async function startSilentProxy(): Promise<{ url: string; close: () => void }> {
  const sockets = new Set<Socket>();
  const server: Server = createServer(socket => {
    sockets.add(socket);
    socket.on("error", () => {});
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => {
      for (const socket of sockets) socket.destroy();
      server.close();
    },
  };
}

// Windows has no signals to send.
describe.skipIf(process.platform === "win32")("agent-intent recover, interrupted", () => {
  let stateHome: string;
  let sessionPath: string;
  let proxy: Awaited<ReturnType<typeof startSilentProxy>>;

  beforeEach(async () => {
    stateHome = mkdtempSync(path.join(tmpdir(), "wallet-cli-test-"));
    proxy = await startSilentProxy();
    const identity = createSoftwareAgentIdentity();
    const restoreStateHome = pointStateHomeAt(stateHome);
    try {
      saveAgentIntentKeyFile("test-agent", identity.exportSecretKey());
    } finally {
      restoreStateHome();
    }
    sessionPath = writeSessionIn(stateHome, {
      accounts: [],
      agentIntentProfiles: [
        {
          profileId: "test-agent",
          displayName: "Test agent",
          description: "Tests the interruption",
          source: "other",
          environment: "staging",
          bffBaseUrl: "https://bff.example",
          publicKey: identity.publicKey,
          keyStore: "plaintext-file",
          trustchainId: "app18-root",
          enrollmentExpiresAt: "2026-01-01T00:00:00.000Z",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });
  });
  afterEach(() => {
    proxy.close();
    rmSync(stateHome, { recursive: true, force: true });
  });

  it.each(["SIGINT", "SIGTERM"] as const)(
    "reports the failure and clears the pending recovery on %s",
    async signal => {
      const recover = ["agent-intent", "recover", "--profile", "test-agent", "--output", "json"];
      const proc = Bun.spawn(["bun", "--cwd", ROOT, path.join(ROOT, "src/cli.ts"), ...recover], {
        env: {
          ...process.env,
          ...stateHomeEnv(stateHome),
          HTTPS_PROXY: proxy.url,
          https_proxy: proxy.url,
          HTTP_PROXY: proxy.url,
          http_proxy: proxy.url,
          NO_PROXY: "",
          no_proxy: "",
          DO_NOT_TRACK: "1",
        },
        stdin: "ignore",
        stdout: "pipe",
        stderr: "ignore",
        timeout: 20_000,
        killSignal: "SIGKILL",
      });
      const decoder = new TextDecoder();
      let stdout = "";
      let signalled = false;
      for await (const chunk of proc.stdout) {
        stdout += decoder.decode(chunk, { stream: true });
        if (!signalled && stdout.includes("recoveryUrl")) {
          signalled = true;
          expect(readFileSync(sessionPath, "utf8")).toContain("pendingRecovery");
          proc.kill(signal);
        }
      }

      expect(await proc.exited).toBe(1);
      expect(stdout).toContain("Recovery did not complete (Recovery interrupted.)");
      expect(readFileSync(sessionPath, "utf8")).not.toContain("pendingRecovery");
    },
    30_000,
  );
});
