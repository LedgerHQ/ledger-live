import "./live-common-setup";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { AddressSchema } from "@domain/entity-network";
import { installOutputCapture } from "./shared/ui";
import { CliProcessExitError } from "./cli-process-exit-error";
import { USDT_TOKEN_INFO, USDT_TOKEN_JSON } from "./testing/cal-fixtures";
import { SwapBackendError } from "./commands/swap/swap-backend-error";
import { WalletCliDeviceError } from "./device/wallet-cli-device-error";
import { EarnApiHttpError } from "./wallet/earn/api";
import {
  AccountKeySchema,
  DerivationPathSchema,
  NetworkIdSchema,
} from "./shared/accountDescriptor";

const XPUB = AccountKeySchema.parse("xpub6BosfCnifzxcA");

const { createCommandOutput } = await import("./output");

describe("JsonCommandOutput", () => {
  const providerError = {
    code: "PAIR_NOT_SUPPORTED",
    type: "float" as const,
    provider: "paraswap",
    message: "Pair not supported",
    parameter: { from: "ethereum", to: "bitcoin" },
  };

  let writes: string[] = [];
  let restoreCapture: (() => void) | null = null;

  beforeEach(() => {
    writes = [];
    restoreCapture = installOutputCapture({
      stdout: chunk => {
        writes.push(chunk);
      },
    });
  });

  afterEach(() => {
    restoreCapture?.();
    restoreCapture = null;
  });

  function parseLines(): unknown[] {
    return writes
      .join("")
      .trim()
      .split("\n")
      .map(line => JSON.parse(line));
  }

  it("emits device-state events as NDJSON before the final envelope", () => {
    const out = createCommandOutput("json", {
      command: "receive",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
    });

    out.deviceState({ code: "awaiting_approval", reason: "unlock" });
    out.address(AddressSchema.parse("0xabc"), true);

    const lines = parseLines();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual({
      type: "device-state",
      command: "receive",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
      state: { code: "awaiting_approval", reason: "unlock" },
      message: "Ledger is locked. Enter your PIN on the device.",
    });
    expect(lines[1]).toMatchObject({
      status: "success",
      command: "receive",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
      address: "0xabc",
      verified: true,
      source: "device",
    });
  });

  it("emits a pre-verify-address NDJSON event so agents can surface the address", () => {
    const out = createCommandOutput("json", {
      command: "receive",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
    });

    out.preVerifyAddress(AddressSchema.parse("0xabc"));

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toEqual({
      type: "pre-verify-address",
      command: "receive",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
      address: "0xabc",
    });
  });

  it("emits a signature-requested device-state event during send before the final envelope", () => {
    const out = createCommandOutput("json", {
      command: "send",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
    });

    out.sendEvent({ type: "prepared", recipient: "0xabc", amount: "0.1 ETH", fees: "0.001 ETH" });
    out.sendEvent({ type: "device-signature-requested" });
    out.sendEvent({ type: "broadcasted", txHash: "0xdeadbeef" });
    out.sendComplete();

    const lines = parseLines();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual({
      type: "device-state",
      command: "send",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
      state: { code: "awaiting_approval", reason: "sign" },
      message: "Review on device. Approve or reject.",
    });
    expect(lines[1]).toMatchObject({
      status: "success",
      command: "send",
      network: "ethereum",
      account: "js:2:ethereum:0x123",
      recipient: "0xabc",
      amount: "0.1 ETH",
      fee: "0.001 ETH",
      tx_hash: "0xdeadbeef",
    });
  });

  it("includes the XRP destination tag in the dry-run result", () => {
    const out = createCommandOutput("json", {
      command: "send",
      network: "ripple:testnet",
      account: "js:2:ripple:rAddress",
    });

    out.sendDryRun({
      recipient: "rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH",
      amount: "1 XRP",
      fees: "0.00001 XRP",
      destinationTag: 0,
    });

    expect(parseLines()[0]).toMatchObject({
      status: "success",
      command: "send",
      network: "ripple:testnet",
      dry_run: true,
      destination_tag: 0,
    });
  });

  it("emits genuine check output as a success envelope", () => {
    const out = createCommandOutput("json", {
      command: "genuine-check",
      network: "device",
    });

    out.genuineCheck();

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      status: "success",
      command: "genuine-check",
      network: "device",
      genuine: true,
    });
    expect((lines[0] as Record<string, unknown>).timestamp).toEqual(expect.any(String));
  });

  it("emits swap quote output as NDJSON with provider errors", () => {
    const out = createCommandOutput("json", {
      command: "swap quote",
      network: "ethereum",
    });

    out.swapQuotes({
      quotes: [
        {
          quoteId: "quote-1",
          from: "ethereum",
          to: "bitcoin",
          rate: 3000,
          providerFee: null,
          networkFee: "gas 21000 (ETH)",
          receiveAmount: 0.05,
          provider: "paraswap",
          amountFrom: "0.1",
        },
      ],
      partialErrors: [providerError],
    });

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      status: "success",
      command: "swap quote",
      network: "ethereum",
      provider_errors: [providerError],
    });
    expect((lines[0] as Record<string, unknown[]>).quotes[0]).toMatchObject({
      quoteId: "quote-1",
      provider: "paraswap",
    });
  });

  it("emits a token() envelope containing the resolved TokenInfo", () => {
    const out = createCommandOutput("json", {
      command: "assets token",
      network: "ethereum",
    });
    out.token(USDT_TOKEN_INFO);

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      status: "success",
      command: "assets token",
      network: "ethereum",
      token: USDT_TOKEN_JSON,
    });
    expect((lines[0] as Record<string, unknown>).token).not.toHaveProperty("unit");
  });

  it("ringInit emits member and snake_case root_id in envelope", () => {
    const out = createCommandOutput("json", { command: "ring init", network: "all" });
    out.ringInit({ memberName: "my-machine (darwin)", rootId: "root-abc" });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      command: "ring init",
      network: "all",
      member: "my-machine (darwin)",
      root_id: "root-abc",
    });
  });

  it("ringKeys emits keys array in envelope", () => {
    const out = createCommandOutput("json", { command: "ring keys", network: "all" });
    out.ringKeys([
      { domain: "prod", firstUsed: "2026-04-27T00:00:00.000Z" },
      { domain: "staging", firstUsed: "2026-04-28T00:00:00.000Z" },
    ]);

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      command: "ring keys",
      keys: [
        { domain: "prod", first_used: "2026-04-27T00:00:00.000Z" },
        { domain: "staging", first_used: "2026-04-28T00:00:00.000Z" },
      ],
    });
  });

  it("ringKeys emits empty keys array when no keys tracked", () => {
    const out = createCommandOutput("json", { command: "ring keys", network: "all" });
    out.ringKeys([]);

    const [line] = parseLines();
    expect(line).toMatchObject({ status: "success", keys: [] });
  });

  it("ringDestroy emits destroyed=true when trustchain was destroyed", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroy({ remoteSucceeded: true, trustchainDestroyed: true, localWiped: true });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      destroyed: true,
      remote_succeeded: true,
      local_wiped: true,
    });
  });

  it("ringDestroy emits destroyed=false and remote_succeeded=true when only app was deactivated", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroy({ remoteSucceeded: true, trustchainDestroyed: false, localWiped: true });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      destroyed: false,
      remote_succeeded: true,
      local_wiped: true,
    });
  });

  it("ringDestroy emits member_ejected=true when the member was ejected from the ring", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroy({
      remoteSucceeded: true,
      trustchainDestroyed: false,
      localWiped: true,
      memberEjected: true,
    });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      destroyed: false,
      remote_succeeded: true,
      member_ejected: true,
      local_wiped: true,
    });
  });

  it("ringDestroy reports member_ejected=false when the remote teardown did not succeed", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    // member_ejected is only meaningful alongside remote_succeeded, so a failed teardown must not
    // report it even if a caller mis-populates memberEjected.
    out.ringDestroy({
      remoteSucceeded: false,
      trustchainDestroyed: false,
      localWiped: true,
      memberEjected: true,
    });

    const [line] = parseLines();
    expect(line).toMatchObject({ remote_succeeded: false, member_ejected: false });
  });

  it("ringDestroy emits destroyed=false and remote_succeeded=false when only local wipe", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroy({ remoteSucceeded: false, trustchainDestroyed: false, localWiped: true });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      destroyed: false,
      remote_succeeded: false,
      local_wiped: true,
    });
  });

  it("ringDestroy emits local_wiped=false when the keychain delete failed", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroy({ remoteSucceeded: false, trustchainDestroyed: false, localWiped: false });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      destroyed: false,
      remote_succeeded: false,
      local_wiped: false,
    });
  });

  it("ringDestroyCancelled emits cancelled:true envelope", () => {
    const out = createCommandOutput("json", { command: "ring destroy", network: "all" });
    out.ringDestroyCancelled();

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      command: "ring destroy",
      network: "all",
      cancelled: true,
    });
  });

  it("ringEncrypt emits output path and byte count", () => {
    const out = createCommandOutput("json", { command: "ring encrypt", network: "all" });
    out.ringEncrypt({ dest: "/tmp/out.enc", bytes: 64 });

    const [line] = parseLines();
    expect(line).toMatchObject({ status: "success", output: "/tmp/out.enc", bytes: 64 });
  });

  it("ringDecrypt emits output path", () => {
    const out = createCommandOutput("json", { command: "ring decrypt", network: "all" });
    out.ringDecrypt({ dest: "/tmp/out.txt" });

    const [line] = parseLines();
    expect(line).toMatchObject({ status: "success", output: "/tmp/out.txt" });
  });

  it("emits swapExecuteFullResult with both display-unit and atomic amounts, the rate and the balance check", () => {
    const out = createCommandOutput("json", {
      command: "swap execute",
      network: "ethereum",
    });

    out.swapExecuteFullResult({
      from: "ethereum",
      to: "bitcoin",
      provider: "changelly",
      amount: "0.1 ETH",
      transactionId: "tx-123",
      payload: {
        swapId: "swap-abc",
        payinAddress: "0x000000000000000000000000000000000000dead",
      } as unknown as Parameters<typeof out.swapExecuteFullResult>[0]["payload"],
      operationHash: "0xopHash",
      swapId: "swap-abc",
      amountExpectedTo: "0.0025",
      amountExpectedToAtomic: "250000",
      magnitudeAwareRate: "2500000",
      balanceCheck: { checked: false, reason: "fee estimation unavailable" },
    });

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      status: "success",
      command: "swap execute",
      network: "ethereum",
      from: "ethereum",
      to: "bitcoin",
      provider: "changelly",
      transactionId: "tx-123",
      operationHash: "0xopHash",
      swapId: "swap-abc",
      // The normalization fix: both the human-readable and the raw atomic amount are exposed,
      // alongside the magnitude-aware rate.
      amountExpectedTo: "0.0025",
      amountExpectedToAtomic: "250000",
      magnitudeAwareRate: "2500000",
      balanceCheck: { checked: false, reason: "fee estimation unavailable" },
    });
  });

  it("emits swap quote unavailability as an NDJSON error envelope", () => {
    const out = createCommandOutput("json", {
      command: "swap quote",
      network: "ethereum",
    });

    expect(() => out.swapQuotesUnavailable("No quotes available", [providerError])).toThrow(
      CliProcessExitError,
    );

    const lines = parseLines();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toEqual({
      ok: false,
      error: {
        command: "swap quote",
        code: "swap_quotes_unavailable",
        message: "No quotes available",
        provider_errors: [providerError],
      },
    });
  });

  it("emits a missing OS keychain as a keychain_unavailable error envelope with exit code 1", async () => {
    const { KeychainUnavailableError } = await import("./key-ring/keychain-unavailable-error");
    const out = createCommandOutput("json", { command: "agent-intent enroll", network: "all" });

    const err = await out
      .run(async () => {
        throw new KeychainUnavailableError("No OS keychain is available.");
      })
      .catch((e: unknown) => e);

    expect(err).toBeInstanceOf(CliProcessExitError);
    expect((err as CliProcessExitError).code).toBe(1);
    expect(parseLines()).toEqual([
      {
        ok: false,
        error: {
          command: "agent-intent enroll",
          code: "keychain_unavailable",
          message: "No OS keychain is available.",
        },
      },
    ]);
  });

  it.each([
    {
      kind: "access_denied" as const,
      fields: {
        usb_access_error: "LIBUSB_ERROR_ACCESS",
        hint: "The host refused USB access to the Ledger (sandbox, udev rules or permissions), or another process holds it (Ledger Live, or a browser tab using WebUSB).",
      },
    },
    { kind: "other" as const, fields: { usb_access_error: "LIBUSB_ERROR_ACCESS" } },
  ])(
    "adds the failed USB open to a device error envelope ($kind) (LIVE-31394)",
    async ({ kind, fields }) => {
      const { WalletCliDeviceError } = await import("./device/wallet-cli-device-error");
      const out = createCommandOutput("json", { command: "genuine-check", network: "all" });
      const cause = new Error("No Ledger device found. Unlock the device and try again.");

      await out
        .run(async () => {
          throw new WalletCliDeviceError({
            code: "unknown",
            cause,
            usbAccess: { error: "LIBUSB_ERROR_ACCESS", kind },
          });
        })
        .catch(() => {});

      expect(parseLines()).toEqual([
        {
          ok: false,
          error: { command: "genuine-check", code: "unknown", message: cause.message, ...fields },
        },
      ]);
    },
  );

  it("adds no USB fields to a device error without a failed USB open", async () => {
    const { WalletCliDeviceError } = await import("./device/wallet-cli-device-error");
    const out = createCommandOutput("json", { command: "genuine-check", network: "all" });

    await out
      .run(async () => {
        throw new WalletCliDeviceError({ code: "timeout" });
      })
      .catch(() => {});

    expect(Object.keys((parseLines()[0] as { error: object }).error)).toEqual([
      "command",
      "code",
      "message",
    ]);
  });

  const baseAgentIntentProfile = {
    profileId: "test-agent",
    displayName: "Test Agent",
    description: "Remote agent that proposes intents for review.",
    source: "openclaw" as const,
    environment: "staging" as const,
    bffBaseUrl: "https://global.api.stg.ledger-test.com/agent-intent",
    publicKey: "0236cb7ebc1a324bd02abac533f7904f9579cc581c772285fecc6f5157a960b076",
    keyStore: "os-keychain" as const,
    enrollmentExpiresAt: "2026-09-22T11:28:46.999Z",
    createdAt: "2026-09-22T10:58:47.007Z",
  };

  it("agentIntentProfiles emits a profiles array with redacted bffBaseUrl and derived status", () => {
    const out = createCommandOutput("json", { command: "agent-intent list", network: "all" });
    out.agentIntentProfiles([
      {
        ...baseAgentIntentProfile,
        bffBaseUrl: "https://user:secret@global.api.stg.ledger-test.com/agent-intent",
        trustchainId: "tc-1",
      },
    ]);

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      profiles: [
        expect.objectContaining({
          profileId: "test-agent",
          bffBaseUrl: "https://global.api.stg.ledger-test.com/agent-intent",
          profileStatus: "enrolled",
        }),
      ],
    });
    expect(JSON.stringify(line)).not.toContain("secret");
  });

  it("agentIntentProfileShow nests the profile under `profile` and includes the fingerprint", () => {
    const out = createCommandOutput("json", { command: "agent-intent show", network: "all" });
    out.agentIntentProfileShow({ ...baseAgentIntentProfile, trustchainId: "tc-1" });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      profile: expect.objectContaining({
        profileId: "test-agent",
        profileStatus: "enrolled",
        fingerprint: expect.any(String),
      }),
    });
  });

  it("agentIntentProfileShow reports the profile's key store", () => {
    const out = createCommandOutput("json", { command: "agent-intent show", network: "all" });
    out.agentIntentProfileShow({ ...baseAgentIntentProfile, keyStore: "plaintext-file" });

    const [line] = parseLines();
    expect(line).toMatchObject({ profile: { keyStore: "plaintext-file" } });
  });

  it("agentIntentEnrollmentPending emits an enrollment-pending event, not a final envelope", () => {
    const out = createCommandOutput("json", { command: "agent-intent enroll", network: "all" });
    out.agentIntentEnrollmentPending({
      profileId: "test-agent",
      enrollmentUrl: "https://example.com/enroll?x=1",
      fingerprint: "Ez4f ubY2 TD8k Ve",
      expiresAt: "2026-09-22T11:28:46.999Z",
      keyStore: "plaintext-file",
    });

    const [line] = parseLines();
    expect(line).toEqual({
      type: "enrollment-pending",
      command: "agent-intent enroll",
      network: "all",
      profileId: "test-agent",
      enrollmentUrl: "https://example.com/enroll?x=1",
      fingerprint: "Ez4f ubY2 TD8k Ve",
      expiresAt: "2026-09-22T11:28:46.999Z",
      keyStore: "plaintext-file",
    });
  });

  it("agentIntentEnrolled emits enrolled:true with the trustchain id and access environment", () => {
    const out = createCommandOutput("json", { command: "agent-intent enroll", network: "all" });
    out.agentIntentEnrolled({
      profileId: "test-agent",
      trustchainId: "tc-1",
      accountAccessEnvironment: "staging",
      keyStore: "plaintext-file",
    });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      profileId: "test-agent",
      trustchainId: "tc-1",
      accountAccessEnvironment: "staging",
      keyStore: "plaintext-file",
      enrolled: true,
    });
  });

  it("agentIntentRecoveryPending emits a recovery-pending event, not a final envelope", () => {
    const out = createCommandOutput("json", { command: "agent-intent recover", network: "all" });
    out.agentIntentRecoveryPending({
      profileId: "test-agent",
      recoveryUrl: "https://example.com/agents/new?recovery=true",
      fingerprint: "Ez4f ubY2 TD8k Ve",
      expiresAt: "2026-09-22T11:28:46.999Z",
    });

    const [line] = parseLines();
    expect(line).toEqual({
      type: "recovery-pending",
      command: "agent-intent recover",
      network: "all",
      profileId: "test-agent",
      recoveryUrl: "https://example.com/agents/new?recovery=true",
      fingerprint: "Ez4f ubY2 TD8k Ve",
      expiresAt: "2026-09-22T11:28:46.999Z",
    });
  });

  it("agentIntentRecovered emits recovered:true with the trustchain id", () => {
    const out = createCommandOutput("json", { command: "agent-intent recover", network: "all" });
    out.agentIntentRecovered({ profileId: "test-agent", trustchainId: "tc-1" });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      profileId: "test-agent",
      trustchainId: "tc-1",
      recovered: true,
    });
  });

  it("agentIntentProfileShow redacts credentials embedded in the Keycloak URL", () => {
    const out = createCommandOutput("json", { command: "agent-intent show", network: "all" });
    out.agentIntentProfileShow({
      ...baseAgentIntentProfile,
      keycloakBaseUrl: "https://user:secret@keycloak.example.com/",
    });

    const [line] = parseLines();
    expect(line).toMatchObject({
      profile: expect.objectContaining({ keycloakBaseUrl: "https://keycloak.example.com/" }),
    });
    expect(JSON.stringify(line)).not.toContain("secret");
  });

  it("reconcileDiscoveredLabels() patches buffered account labels before flushDiscovery emits them", () => {
    const descriptor = {
      purpose: "account",
      version: "2",
      type: "utxo",
      network: NetworkIdSchema.parse("bitcoin"),
      key: XPUB,
      path: DerivationPathSchema.parse("m/84h/0h/0h"),
    } as const;
    const out = createCommandOutput("json", {
      command: "account discover",
      network: "bitcoin",
    });

    out.discoveredAccount({ descriptor, freshAddress: "bc1qfirst", label: "bitcoin-native-1" });
    out.discoveredAccount({ descriptor, freshAddress: "bc1qsecond", label: "bitcoin-native-2" });
    out.reconcileDiscoveredLabels(["bitcoin-native-1", "bitcoin-native-3"]);
    out.flushDiscovery();

    const [line] = parseLines();
    expect(line).toMatchObject({
      accounts: [
        { label: "bitcoin-native-1", freshAddress: "bc1qfirst" },
        { label: "bitcoin-native-3", freshAddress: "bc1qsecond" },
      ],
    });
  });

  it("agentIntentSync emits the four imported/unchanged/skipped/invalid arrays", () => {
    const out = createCommandOutput("json", { command: "agent-intent sync", network: "all" });
    out.agentIntentSync({
      imported: [{ status: "imported", label: "eth-1", network: "ethereum" }],
      unchanged: [],
      skipped: [{ status: "skipped", id: "js:2:polkadot:x:default", reason: "family unsupported" }],
      invalid: [{ status: "invalid", id: "js:2:ethereum::ethM", reason: "empty address" }],
    });

    const [line] = parseLines();
    expect(line).toMatchObject({
      status: "success",
      imported: [{ status: "imported", label: "eth-1", network: "ethereum" }],
      unchanged: [],
      skipped: [{ status: "skipped", id: "js:2:polkadot:x:default", reason: "family unsupported" }],
      invalid: [{ status: "invalid", id: "js:2:ethereum::ethM", reason: "empty address" }],
    });
  });

  describe("error envelope code", () => {
    function failWith(error: unknown): unknown {
      const out = createCommandOutput("json", { command: "swap execute", network: "ethereum" });
      expect(() => out.fail(error)).toThrow(CliProcessExitError);
      return parseLines()[0];
    }

    it("exposes the name of a typed error as code", () => {
      const notEnoughBalance = Object.assign(new Error("Insufficient balance"), {
        name: "NotEnoughBalance",
      });

      expect(failWith(notEnoughBalance)).toEqual({
        ok: false,
        error: {
          command: "swap execute",
          code: "NotEnoughBalance",
          message: "Insufficient balance",
        },
      });
    });

    it("adds http_status for swap backend rejections", () => {
      expect(
        failWith(new SwapBackendError("The swap provider rejected the request.", 401)),
      ).toEqual({
        ok: false,
        error: {
          command: "swap execute",
          code: "SwapBackendError",
          message: "The swap provider rejected the request.",
          http_status: 401,
        },
      });
    });

    it("adds http_status and the host for Earn API failures", () => {
      const earnError = new EarnApiHttpError(
        "Earn API GET /v0/grow failed: 503 Service Unavailable",
        "https://earn.api.live.ledger.com/v0/grow",
        503,
      );

      expect(failWith(earnError)).toEqual({
        ok: false,
        error: {
          command: "swap execute",
          code: "EarnApiHttpError",
          message: "Earn API GET /v0/grow failed: 503 Service Unavailable",
          http_status: 503,
          host: "earn.api.live.ledger.com",
          hint: "Request to earn.api.live.ledger.com failed with HTTP 503.",
        },
      });
    });

    it("names the host of a failed request and how to allow it in a sandbox", () => {
      const socketClosed = Object.assign(new Error("Socket is closed"), {
        config: { url: "https://explorers.api.live.ledger.com/blockchain/v4/eth/block/current" },
      });

      expect(failWith(new Error("UnexpectedGetBalanceError", { cause: socketClosed }))).toEqual({
        ok: false,
        error: {
          command: "swap execute",
          message: "UnexpectedGetBalanceError",
          host: "explorers.api.live.ledger.com",
          hint: "Could not reach explorers.api.live.ledger.com. If wallet-cli runs in a sandbox, allow explorers.api.live.ledger.com in its network allowlist.",
        },
      });
    });

    it("names the host of a failed request behind a device error", () => {
      const socketClosed = Object.assign(new Error("Socket is closed"), {
        config: { url: "https://explorers.api.live.ledger.com/blockchain/v4/eth/block/current" },
      });
      const deviceError = WalletCliDeviceError.fromUnknown(
        new Error("UnexpectedGetBalanceError", { cause: socketClosed }),
      );

      expect(failWith(deviceError)).toMatchObject({
        ok: false,
        error: {
          host: "explorers.api.live.ledger.com",
          hint: "Could not reach explorers.api.live.ledger.com. If wallet-cli runs in a sandbox, allow explorers.api.live.ledger.com in its network allowlist.",
        },
      });
    });

    it("keeps the USB hint over a failed request on a failed USB open", () => {
      const socketClosed = Object.assign(new Error("Socket is closed"), {
        config: { url: "https://explorers.api.live.ledger.com/blockchain/v4/eth/block/current" },
      });
      const usbAccess = { error: "LIBUSB_ERROR_ACCESS", kind: "access_denied" } as const;
      const deviceError = new WalletCliDeviceError(
        { code: "unknown", cause: socketClosed, usbAccess },
        { cause: socketClosed },
      );

      const envelope = failWith(deviceError);

      expect(envelope).toMatchObject({
        error: {
          usb_access_error: "LIBUSB_ERROR_ACCESS",
          hint: expect.stringMatching(/^The host refused USB access/),
        },
      });
      expect(envelope).not.toMatchObject({ error: { host: expect.anything() } });
    });

    it.each([
      new Error("boom"),
      new TypeError("cannot read properties of undefined"),
      new RangeError("invalid array length"),
    ])("omits code for a built-in $name", error => {
      expect(failWith(error)).toEqual({
        ok: false,
        error: { command: "swap execute", message: error.message },
      });
    });
  });
});
