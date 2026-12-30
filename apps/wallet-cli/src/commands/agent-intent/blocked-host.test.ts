import "../../live-common-setup";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { installOutputCapture } from "../../shared/ui";
import {
  activateAgentIntentMocks,
  deactivateAgentIntentMocks,
  realAgentIntentSdk,
} from "./__test-helpers__/agent-intent-mocks";

const agent = realAgentIntentSdk.createSoftwareAgentIdentity();
const SENDER = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";
const RECIPIENT = "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359";
const INTENT_ID = "0192f7a4-0000-7000-8000-000000000001";
const ACCESS_TOKEN = "access-token-1";
const SERVICE_HOST = "intents.example.com";
const KEYCLOAK_HOST = "global.api.prd.ledger.com";
const TRUSTCHAIN_HOST = "trustchain.api.live.ledger.com";
const CHALLENGE = {
  tlv: ["01", "02", "12", "14", "15", "16", "20", "32", "33", "60"]
    .map(tag => `${tag}0100`)
    .join(""),
  json: { host: TRUSTCHAIN_HOST },
};
const USDC_ID = "ethereum/erc20/usd__coin";
const PENDING_INTENT = {
  id: INTENT_ID,
  agentPubkey: agent.publicKey,
  status: "pending",
  createdAt: "2026-10-07T10:00:00Z",
  updatedAt: "2026-10-07T10:05:00Z",
  intent: {
    type: "send",
    network: "ethereum",
    sender: SENDER,
    recipient: RECIPIENT,
    amount: "10000000000000000",
    asset: { type: "native" },
    feeStrategy: "medium",
  },
};

const profile = {
  profileId: "bot",
  displayName: "Bot",
  description: "Remote agent that proposes intents for review.",
  source: "openclaw",
  environment: "production",
  bffBaseUrl: `https://${SERVICE_HOST}/agent-intent`,
  publicKey: agent.publicKey,
  trustchainId: "tc-1",
  enrollmentExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  createdAt: new Date().toISOString(),
};

type Answer = (url: URL, init: RequestInit | undefined) => Response;

let signedIn: boolean;
let stdout: string[];
let stderr: string[];
let restoreOutput: () => void;
const originalFetch = globalThis.fetch;

beforeAll(() =>
  activateAgentIntentMocks({
    sessionRead: async () => ({ accounts: [], getAgentIntentProfile: () => profile }),
    keychain: { loadAgentIntentSecretKey: async () => agent.exportSecretKey() },
    sdk: {
      createAgentIntentClient: (
        options: Parameters<typeof realAgentIntentSdk.createAgentIntentClient>[0],
      ) =>
        realAgentIntentSdk.createAgentIntentClient({
          ...options,
          ...(signedIn
            ? { tokenProvider: realAgentIntentSdk.staticAccessTokenProvider(ACCESS_TOKEN) }
            : {}),
        }),
    },
    tokenLookup: {
      findEthereumSwapAsset: async (id: string) =>
        id === USDC_ID
          ? { id, ticker: "USDC", decimals: 6, contract: RECIPIENT }
          : { id, ticker: "ETH", decimals: 18 },
    },
    swapQuote: {
      fetchAgentSwapQuote: async () => ({
        provider: "velora",
        receiveAmount: 1250,
        needsTokenApproval: false,
      }),
    },
  }),
);
afterAll(() => deactivateAgentIntentMocks());

beforeEach(() => {
  signedIn = false;
  stdout = [];
  stderr = [];
  restoreOutput = installOutputCapture({
    stdout: chunk => stdout.push(chunk),
    stderr: chunk => stderr.push(chunk),
  });
});
afterEach(() => {
  restoreOutput();
  globalThis.fetch = originalFetch;
});

type Handler = (input: { flags: Record<string, unknown> }) => Promise<void>;

const commands = {
  send: {
    command: (await import("./send")).default,
    flags: {
      from: SENDER,
      to: RECIPIENT,
      amount: "0.01 ETH",
      "fee-strategy": "medium",
      "dry-run": false,
    },
  },
  swap: {
    command: (await import("./swap")).default,
    flags: { sender: SENDER, from: "ethereum", to: USDC_ID, amount: "0.5", "dry-run": false },
  },
  intents: { command: (await import("./intents")).default, flags: {} },
  status: { command: (await import("./status")).default, flags: { intent: INTENT_ID } },
  cancel: { command: (await import("./cancel")).default, flags: { intent: INTENT_ID, yes: true } },
};
type CommandName = keyof typeof commands;
const COMMAND_NAMES = Object.keys(commands) as CommandName[];

async function run(name: CommandName, output: "human" | "json", answer: Answer): Promise<unknown> {
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) =>
    answer(new URL(input), init)) as typeof fetch;
  const { command, flags } = commands[name];
  const { handler } = command as unknown as { handler: Handler };
  return handler({ flags: { profile: "bot", output, ...flags } }).catch((e: unknown) => e);
}

async function jsonError(name: CommandName, answer: Answer): Promise<Record<string, unknown>> {
  await run(name, "json", answer);
  return JSON.parse(stdout.join("")).error;
}

function resetConnection(url: URL): never {
  throw Object.assign(new TypeError("The socket connection was closed unexpectedly."), {
    code: "ECONNRESET",
    path: url.href,
  });
}

function refuseTunnel(): Response {
  return new Response("Proxy refused to open a tunnel: 403 Forbidden", { status: 403 });
}

describe.each(COMMAND_NAMES)("agent-intent %s behind a sandbox that blocks a host", name => {
  it("asks to allow the sign-in host a proxy refuses, on stderr and in JSON", async () => {
    const hint =
      `The request to ${KEYCLOAK_HOST} was refused (HTTP 403). If wallet-cli runs in a sandbox, ` +
      `allow ${KEYCLOAK_HOST} in its network allowlist.`;

    await run(name, "human", refuseTunnel);
    expect(stderr.join("")).toContain(hint);

    expect(await jsonError(name, refuseTunnel)).toMatchObject({
      message: expect.stringContaining('Could not authenticate profile "bot"'),
      host: KEYCLOAK_HOST,
      hint,
    });
  });

  it("names the sign-in host that cuts the connection", async () => {
    const hint = `Could not reach ${KEYCLOAK_HOST}.`;

    await run(name, "human", resetConnection);
    expect(stderr.join("")).toContain(hint);

    expect(await jsonError(name, resetConnection)).toMatchObject({
      message: expect.stringContaining('Could not authenticate profile "bot"'),
      host: KEYCLOAK_HOST,
      hint: expect.stringContaining(hint),
    });
  });

  it("names the service host once signed in, without its URL or the access token", async () => {
    signedIn = true;

    for (const answer of [refuseTunnel, resetConnection]) {
      stdout = [];
      expect(await jsonError(name, answer)).toMatchObject({
        host: SERVICE_HOST,
        hint: expect.stringContaining(`allow ${SERVICE_HOST} in its network allowlist`),
      });
      await run(name, "human", answer);
    }

    const printed = stdout.join("") + stderr.join("");
    expect(printed).not.toContain(`https://${SERVICE_HOST}`);
    expect(printed).not.toContain(ACCESS_TOKEN);
  });

  it.each([
    [400, undefined],
    [401, "token_expired"],
    [403, "not_a_member"],
    [404, undefined],
    [429, undefined],
  ])("names no host when the service itself answers HTTP %p %p", async (status, type) => {
    signedIn = true;

    const error = await jsonError(name, () => Response.json({ message: "no", type }, { status }));

    expect(error.message).toEqual(expect.any(String));
    expect(error).not.toHaveProperty("host");
    expect(error).not.toHaveProperty("hint");
  });

  it("names the service host without blaming a sandbox when the service fails", async () => {
    signedIn = true;

    const error = await jsonError(name, () => new Response("unavailable", { status: 503 }));

    expect(error).toMatchObject({
      host: SERVICE_HOST,
      hint: `Request to ${SERVICE_HOST} failed with HTTP 503.`,
    });
  });

  it("names the service host when a proxy asks for credentials", async () => {
    signedIn = true;

    const error = await jsonError(name, () => new Response("proxy login", { status: 407 }));

    expect(error).toMatchObject({ host: SERVICE_HOST });
  });

  it("says a host did not answer in time instead of asking to allow it", async () => {
    const error = await jsonError(name, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });

    expect(error).toMatchObject({
      host: KEYCLOAK_HOST,
      hint: `${KEYCLOAK_HOST} did not answer in time (TimeoutError).`,
    });
  });

  it("names the service host when its answer stalls after HTTP 200", async () => {
    signedIn = true;
    const timeout = new DOMException("The operation timed out.", "TimeoutError");

    const error = await jsonError(
      name,
      () => new Response(new ReadableStream({ pull: body => body.error(timeout) })),
    );

    expect(error).toMatchObject({
      host: SERVICE_HOST,
      hint: `${SERVICE_HOST} did not answer in time (TimeoutError).`,
    });
  });

  it.each([403, 407])(
    "names the host when a proxy answers the sign-in POST with HTTP %p after a successful challenge",
    async status => {
      const error = await jsonError(name, (_url, init) =>
        init?.method === "POST"
          ? new Response("Proxy refused", { status })
          : Response.json(CHALLENGE),
      );

      expect(error).toMatchObject({ host: TRUSTCHAIN_HOST });
    },
  );

  it("names no host when sign-in refuses the agent", async () => {
    const error = await jsonError(name, (_url, init) =>
      init?.method === "POST"
        ? Response.json({ message: "not a member" }, { status: 403 })
        : Response.json(CHALLENGE),
    );

    expect(error.message).toContain("not a member");
    expect(error).not.toHaveProperty("host");
  });
});

describe("agent-intent proposals behind a sandbox that blocks a host", () => {
  it.each(["send", "swap"] as const)(
    "doesn't tell %s to look for an intent when the sign-in POST is cut",
    async name => {
      const error = await jsonError(name, (url, init) =>
        init?.method === "POST" ? resetConnection(url) : Response.json(CHALLENGE),
      );

      expect(error.host).toBe(TRUSTCHAIN_HOST);
      expect(error.message).toContain('Could not authenticate profile "bot"');
      expect(error.message).not.toContain("look for the intent");
    },
  );

  it.each(["send", "swap"] as const)(
    "keeps telling %s to look for the intent before a retry, next to the blocked host",
    async name => {
      signedIn = true;

      expect(await jsonError(name, resetConnection)).toMatchObject({
        message: expect.stringMatching(/look for the intent .* before re-running/),
        host: SERVICE_HOST,
      });
    },
  );
});

describe("agent-intent intents when the service answers", () => {
  it("names no host for an answer it can't read", async () => {
    signedIn = true;

    const error = await jsonError("intents", () => new Response("not json"));

    expect(error.message).toEqual(expect.any(String));
    expect(error).not.toHaveProperty("host");
  });
});

describe("agent-intent cancel when only the cancel request is stopped", () => {
  it("names the service host", async () => {
    signedIn = true;

    const error = await jsonError("cancel", (_url, init) =>
      init?.method === "POST" ? refuseTunnel() : Response.json(PENDING_INTENT),
    );

    expect(error).toMatchObject({ host: SERVICE_HOST });
  });

  it("names no host when the service refuses the cancel and the read after it is cut", async () => {
    signedIn = true;
    let reads = 0;

    const error = await jsonError("cancel", (url, init) => {
      if (init?.method === "POST") return Response.json({ message: "no" }, { status: 400 });
      reads++;
      return reads === 1 ? Response.json(PENDING_INTENT) : resetConnection(url);
    });

    expect(error.message).toContain("refused to cancel intent");
    expect(error).not.toHaveProperty("host");
  });
});
