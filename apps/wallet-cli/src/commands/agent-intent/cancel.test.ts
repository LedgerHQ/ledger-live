import "../../live-common-setup";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { AgentIntentHttpError, type AgentIntentRecord } from "@ledgerhq/agent-intent-sdk";
import { CliProcessExitError } from "../../cli-process-exit-error";
import { installOutputCapture } from "../../shared/ui";
import {
  activateAgentIntentMocks,
  deactivateAgentIntentMocks,
  realAgentIntentSdk,
} from "./__test-helpers__/agent-intent-mocks";

const agent = realAgentIntentSdk.createSoftwareAgentIdentity();
const SECRET_KEY = agent.exportSecretKey();

const SENDER = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed";
const RECIPIENT = "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359";
const INTENT_ID = "0192f7a4-0000-7000-8000-000000000001";

const enrolledProfile = {
  profileId: "bot",
  displayName: "Bot",
  description: "Remote agent that proposes intents for review.",
  source: "openclaw",
  environment: "staging",
  bffBaseUrl: "https://global.api.stg.ledger-test.com/agent-intent",
  publicKey: agent.publicKey,
  trustchainId: "tc-1",
  enrollmentExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  createdAt: new Date().toISOString(),
};

function record(status: string): AgentIntentRecord {
  return {
    id: serviceId ?? INTENT_ID,
    agentPubkey: agent.publicKey,
    status,
    createdAt: "2026-10-07T10:00:00Z",
    updatedAt: "2026-10-07T10:05:00Z",
    intent: intentOverride ?? {
      type: "send",
      network: "ethereum",
      sender: SENDER,
      recipient: RECIPIENT,
      amount: "10000000000000000",
      asset: { type: "native" },
      feeStrategy: "medium",
      ...(description === undefined ? {} : { description }),
    },
  };
}

let profiles: Record<string, unknown>;
let secretKeyReads: number;
/** What the service answers to each successive read: a status, or an error to throw. */
let readStatuses: (string | Error)[];
let reads: string[];
let readError: Error | undefined;
let description: string | undefined;
/** Replaces the default ETH send the service reads back. */
let intentOverride: AgentIntentRecord["intent"] | undefined;
/** The id the service echoes back, when a test needs it to differ from the one asked for. */
let serviceId: string | undefined;
let cancelImpl: (intentId: string) => Promise<void>;
let cancels: string[];
let canAsk: boolean;
let answer: boolean | CliProcessExitError;
let questions: string[];
let stdout: string[];
let stderr: string[];

beforeAll(() =>
  activateAgentIntentMocks({
    sessionRead: async () => ({ getAgentIntentProfile: (id: string) => profiles[id] }),
    keychain: {
      loadAgentIntentSecretKey: async () => {
        secretKeyReads++;
        return SECRET_KEY;
      },
    },
    sdk: {
      createAgentIntentClient: () => ({
        publicKey: agent.publicKey,
        getIntent: async (intentId: string) => {
          reads.push(intentId);
          if (readError) throw readError;
          const next = readStatuses.length > 1 ? readStatuses.shift()! : readStatuses[0];
          if (next instanceof Error) throw next;
          return record(next);
        },
        cancelIntent: async (intentId: string) => {
          cancels.push(intentId);
          return cancelImpl(intentId);
        },
      }),
    },
    tokenLookup: {
      findEthereumToken: async () => null,
      findEthereumSwapAsset: async () => null,
      findSolanaToken: async () => null,
    },
    confirmPrompt: {
      canAskToConfirm: () => canAsk,
      askToConfirm: async (question: string) => {
        questions.push(question);
        if (answer instanceof CliProcessExitError) throw answer;
        return answer;
      },
    },
  }),
);
afterAll(() => deactivateAgentIntentMocks());

const { default: cancelCommand } = await import("./cancel");

type CancelFlags = { profile: string; intent: string; yes: boolean; output?: "human" | "json" };

function runCancel(overrides: Partial<CancelFlags> = {}) {
  const flags: CancelFlags = { profile: "bot", intent: INTENT_ID, yes: true, ...overrides };
  return (
    cancelCommand as unknown as { handler: (a: { flags: CancelFlags }) => Promise<void> }
  ).handler({ flags });
}

function jsonResult(): Record<string, unknown> {
  return JSON.parse(stdout.join("").trim().split("\n").at(-1) ?? "{}");
}

describe("agent-intent cancel", () => {
  let restore: () => void;

  beforeEach(() => {
    profiles = { bot: enrolledProfile };
    secretKeyReads = 0;
    readStatuses = ["crafted", "cancelled"];
    reads = [];
    readError = undefined;
    description = undefined;
    intentOverride = undefined;
    serviceId = undefined;
    cancelImpl = async () => {};
    cancels = [];
    canAsk = false;
    answer = false;
    questions = [];
    stdout = [];
    stderr = [];
    restore = installOutputCapture({
      stdout: chunk => stdout.push(chunk),
      stderr: chunk => stderr.push(chunk),
    });
  });

  afterEach(() => restore());

  it("cancels with --yes and reports the service's state as stable JSON", async () => {
    await runCancel({ output: "json" });

    expect(cancels).toEqual([INTENT_ID]);
    expect(reads).toEqual([INTENT_ID, INTENT_ID]);
    expect(questions).toEqual([]);
    expect(jsonResult()).toMatchObject({
      status: "success",
      command: "agent-intent cancel",
      profileId: "bot",
      cancelled: true,
      alreadyCancelled: false,
      readBack: true,
      intent: { id: INTENT_ID, status: "cancelled", amount: "10000000000000000" },
    });
  });

  it("cancels even when the profile's stored app URL is invalid, since it builds no link", async () => {
    profiles = { bot: { ...enrolledProfile, appUrl: "ledgerwallet://wc/" } };

    await runCancel({ output: "json" });

    expect(cancels).toEqual([INTENT_ID]);
  });

  it("shows a swap's pair and provider, and a Solana send's memo", async () => {
    intentOverride = {
      type: "swap",
      network: "ethereum",
      sender: SENDER,
      fromAsset: "ethereum",
      toAsset: "ethereum/erc20/usd__coin",
      fromAmount: "0.5",
      toAmount: "1250",
      provider: "velora",
    };
    await runCancel();
    expect(stdout.join("")).toContain(
      "Amount:  0.5 ethereum → ~1250 ethereum/erc20/usd__coin via velora",
    );

    stdout = [];
    readStatuses = ["crafted", "cancelled"];
    intentOverride = {
      type: "send",
      network: "solana",
      sender: "29d2S7vB453rNYFdR5Ycwt7y9haRT5fwVwL9zTmBhfV2",
      recipient: "3JF3sEqM796hk5WFqA6EtmEwJQ9quALszsfJyvXNQKy3",
      amount: "500000000",
      asset: { type: "native" },
      memo: "Invoice 42",
    };
    await runCancel({ output: "json" });
    expect(jsonResult()).toMatchObject({
      intent: { displayAmount: "0.5 SOL", memo: "Invoice 42", swap: null },
    });
  });

  it("confirms a cancellation in human output", async () => {
    await runCancel();

    const text = stdout.join("");
    expect(text).toContain(`Intent ${INTENT_ID} cancelled. The user can no longer sign it.`);
    expect(text).toContain("Status:  cancelled (final)");
  });

  it("shows the intent and asks before cancelling when no --yes is given", async () => {
    canAsk = true;
    answer = true;

    await runCancel({ yes: false });

    expect(questions).toEqual(["Cancel this intent? This can't be undone. [y/N] "]);
    expect(stderr.join("")).toContain(`Intent:  ${INTENT_ID}`);
    expect(stderr.join("")).toContain("Amount:  0.01 ETH");
    expect(cancels).toEqual([INTENT_ID]);
  });

  it("strips terminal control characters from the intent it asks about", async () => {
    canAsk = true;
    answer = true;
    description = "pay rent\u001b[2K\rIntent:  someone else";

    await runCancel({ yes: false });

    expect(stderr.join("")).toContain("Note:    pay rent[2KIntent:  someone else");
    expect(stderr.join("")).not.toContain("\u001b");
    expect(stderr.join("")).not.toContain("\r");
  });

  it("leaves the intent alone when the prompt is declined", async () => {
    canAsk = true;
    readStatuses = ["crafted"];

    await runCancel({ yes: false, output: "json" });

    expect(cancels).toEqual([]);
    expect(jsonResult()).toMatchObject({
      profileId: "bot",
      cancelled: false,
      declined: true,
      intentId: INTENT_ID,
    });

    stdout = [];
    stderr = [];
    await runCancel({ yes: false });
    expect(stderr.join("")).toContain(`Not cancelled: intent ${INTENT_ID} is unchanged.`);
  });

  it("exits 130 and cancels nothing on Ctrl-C at the prompt", async () => {
    canAsk = true;
    readStatuses = ["crafted"];
    answer = new CliProcessExitError(130);

    await expect(runCancel({ yes: false, output: "json" })).rejects.toEqual(
      new CliProcessExitError(130),
    );

    expect(cancels).toEqual([]);
    expect(stdout.join("")).toBe("");
  });

  it("requires --yes when no one can answer a prompt, before signing in", async () => {
    await expect(runCancel({ yes: false })).rejects.toThrow(/Re-run with --yes/);

    expect(secretKeyReads).toBe(0);
    expect(reads).toEqual([]);
    expect(cancels).toEqual([]);
  });

  it("reports an intent that was already cancelled without cancelling it again", async () => {
    readStatuses = ["cancelled"];
    canAsk = true;

    await runCancel({ yes: false, output: "json" });

    expect(questions).toEqual([]);
    expect(cancels).toEqual([]);
    expect(jsonResult()).toMatchObject({
      cancelled: true,
      alreadyCancelled: true,
      intent: { status: "cancelled" },
    });
  });

  it.each(["signed", "broadcast", "success", "failed", "rejected", "expired"])(
    "refuses a %s intent without asking or calling the service",
    async status => {
      readStatuses = [status];
      canAsk = true;

      await expect(runCancel({ yes: false })).rejects.toThrow(
        `Intent ${INTENT_ID} is ${status}, so it can't be cancelled`,
      );
      expect(questions).toEqual([]);
      expect(cancels).toEqual([]);
    },
  );

  it("lets the service decide on a state this version doesn't know", async () => {
    readStatuses = ["archived", "cancelled"];

    await runCancel({ output: "json" });

    expect(cancels).toEqual([INTENT_ID]);
    expect(jsonResult()).toMatchObject({ cancelled: true, intent: { status: "cancelled" } });
  });

  // The service answers an illegal transition with a bare 400, without an error type.
  it("reports the current state when the intent moved on before the cancellation", async () => {
    readStatuses = ["crafted", "signed"];
    cancelImpl = async () => {
      throw new AgentIntentHttpError("Illegal transition", 400);
    };

    await expect(runCancel()).rejects.toThrow(
      `Intent ${INTENT_ID} is signed, so it can't be cancelled`,
    );
    expect(cancels).toEqual([INTENT_ID]);
  });

  it("recognizes a 400 from another copy of the SDK's error class", async () => {
    readStatuses = ["crafted", "signed"];
    cancelImpl = async () => {
      throw Object.assign(new Error("Illegal transition"), {
        name: "AgentIntentHttpError",
        status: 400,
      });
    };

    await expect(runCancel()).rejects.toThrow(
      `Intent ${INTENT_ID} is signed, so it can't be cancelled`,
    );
  });

  it.each(["crafted", "archived"])(
    "keeps the service's message for a 400 on a %s intent, which may still be cancellable",
    async status => {
      readStatuses = [status];
      cancelImpl = async () => {
        throw new AgentIntentHttpError("Malformed request", 400);
      };

      await expect(runCancel()).rejects.toThrow(
        `The Agent Intent service refused to cancel intent ${INTENT_ID} (HTTP 400: Malformed request).`,
      );
    },
  );

  it("reports the cancellation even when its new state can't be read back", async () => {
    readStatuses = ["crafted", new Error("socket hang up")];

    await runCancel({ output: "json" });

    expect(cancels).toEqual([INTENT_ID]);
    expect(jsonResult()).toMatchObject({
      cancelled: true,
      readBack: false,
      intent: { status: "cancelled" },
    });
    expect(stderr.join("")).toContain("Cancelled, but its new state could not be read back.");
  });

  it("reports success when another cancel got there first", async () => {
    readStatuses = ["crafted", "cancelled"];
    cancelImpl = async () => {
      throw new AgentIntentHttpError("Illegal transition", 400);
    };

    await runCancel({ output: "json" });

    expect(cancels).toEqual([INTENT_ID]);
    expect(jsonResult()).toMatchObject({
      status: "success",
      cancelled: true,
      alreadyCancelled: true,
      intent: { status: "cancelled" },
    });
  });

  it("flags a state this version doesn't know in the preview and the result", async () => {
    canAsk = true;
    answer = true;
    readStatuses = ["archived", "archived"];

    await runCancel({ yes: false });

    expect(stderr.join("")).toContain("Status:  archived (unknown to this wallet-cli version)");
    expect(stdout.join("")).toContain("Status:  archived (unknown to this wallet-cli version)");
    expect(stdout.join("")).not.toContain("(final)");
  });

  it("strips terminal control characters from the id the service echoes back", async () => {
    serviceId = `${INTENT_ID}\u001b[2K\r`;

    await runCancel();

    const text = stdout.join("");
    expect(text).toContain(`Intent ${INTENT_ID}[2K cancelled.`);
    expect(text).not.toContain("\u001b");
    expect(text).not.toContain("\r");
  });

  it("answers a 404 while reading like an unknown id", async () => {
    readError = new AgentIntentHttpError("Intent not found", 404);

    await expect(runCancel()).rejects.toThrow(
      /has no intent .*doesn't exist, or another agent created it/,
    );
    expect(cancels).toEqual([]);
  });

  it.each([
    [404, undefined, /doesn't let agents cancel intents yet/],
    [405, undefined, /doesn't let agents cancel intents yet/],
    [403, "not_a_member", /not an active agent on its Trustchain/],
    [429, undefined, /rate-limiting requests/],
    [503, undefined, /HTTP 503.*Re-run the command later/],
    [409, undefined, /refused to cancel intent .*\(HTTP 409: detail\)/],
  ])(
    "turns HTTP %d %s from the cancellation into an actionable error",
    async (status, type, message) => {
      cancelImpl = async () => {
        throw new AgentIntentHttpError("detail", status, type);
      };

      await expect(runCancel()).rejects.toThrow(message);
    },
  );

  it("normalizes the id and rejects a malformed one before touching the keychain", async () => {
    await runCancel({ intent: ` ${INTENT_ID.toUpperCase()} ` });
    expect(cancels).toEqual([INTENT_ID]);

    secretKeyReads = 0;
    await expect(runCancel({ intent: "intent-123" })).rejects.toThrow(/is not an intent id/);
    expect(secretKeyReads).toBe(0);
  });

  it("rejects a profile that is not enrolled", async () => {
    profiles = { bot: { ...enrolledProfile, trustchainId: undefined } };

    await expect(runCancel()).rejects.toThrow(/is not enrolled yet/);
    expect(cancels).toEqual([]);
  });

  it("never prints the agent secret key", async () => {
    await runCancel({ output: "json" });
    readStatuses = ["crafted", "cancelled"];
    await runCancel();

    expect(stdout.join("") + stderr.join("")).not.toContain(SECRET_KEY);
  });
});
