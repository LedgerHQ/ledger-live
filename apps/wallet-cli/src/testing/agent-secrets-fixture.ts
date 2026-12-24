import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import {
  CommandStream,
  crypto,
  DerivationPath,
  Permissions,
  SoftwareDevice,
  StreamTree,
} from "@ledgerhq/hw-ledger-key-ring-protocol";
import { saveAgentIntentSecretKey } from "../key-ring/agent-intent-keychain";
import { CHALLENGE_RESPONSE } from "./auth-routes";
import { MockServer, type Route } from "./mock-server";
import { writeSessionIn } from "./session-fixture";
import { pointStateHomeAt, stateHomeEnv } from "./state-home";

export const PROFILE_ID = "bot";
/** One word: a JSON parse error quotes only the first word of the text it was given. */
export const SECRET_VALUE = "hunter2éDoNotLeak";
const ROOT_ID = "agent-root";
export const ENROLLED_APP16_PATH = "m/0'/16'/0'";

export const sectionPath = (id: string) => `m/0'/17'/0'/${id}'/0'`;

export const loginPayload = (id: string, name: string, patch: object = {}) => ({
  schemaVersion: 1,
  id,
  type: "login",
  name,
  data: { username: "alice", password: SECRET_VALUE },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...patch,
});

export const apiKeyPayload = (id: string, name: string, patch: object = {}) =>
  loginPayload(id, name, {
    type: "api_key",
    data: { keyName: "ci-key", value: SECRET_VALUE },
    ...patch,
  });

/** Set `_setTestKeychain` before creating it: the agent key is saved through that seam. */
export class AgentSecretsFixture {
  readonly agent = crypto.randomKeypair();
  readonly credentials = {
    pubkey: crypto.to_hex(this.agent.publicKey),
    privatekey: crypto.to_hex(this.agent.privateKey),
  };
  readonly requests: URL[] = [];
  /** Answers a request before the regular routes do. */
  intercept: (url: URL) => Response | undefined = () => undefined;
  private readonly blobs = new Map<string, string>();
  private readonly stateHome = mkdtempSync(join(tmpdir(), "wallet-cli-agent-secrets-"));
  private readonly server = new MockServer(this.routes());
  private app16Path = ENROLLED_APP16_PATH;
  private sessionPath = "";

  private constructor(
    private readonly owner: ReturnType<typeof crypto.randomKeypair>,
    public tree: StreamTree,
  ) {}

  static async create(): Promise<AgentSecretsFixture> {
    const owner = crypto.randomKeypair();
    const tree = await StreamTree.createNewTree(new SoftwareDevice(owner));
    const fixture = new AgentSecretsFixture(owner, tree);
    await fixture.addMember(ENROLLED_APP16_PATH);
    await fixture.addMember("m/0'/17'/0'", fixture.owner.publicKey);
    fixture.writeProfile();
    const restoreStateHome = pointStateHomeAt(fixture.stateHome);
    try {
      await saveAgentIntentSecretKey(PROFILE_ID, fixture.credentials.privatekey);
    } finally {
      restoreStateHome();
    }
    fixture.server.start();
    return fixture;
  }

  get port(): number {
    return this.server.port;
  }

  get env(): Record<string, string> & { XDG_STATE_HOME: string } {
    return { ...stateHomeEnv(this.stateHome), WALLET_CLI_MOCK_PORT: String(this.port) };
  }

  get session(): string {
    return readFileSync(this.sessionPath, "utf8");
  }

  writeProfile(patch: object = {}): void {
    this.sessionPath = writeSessionIn(this.stateHome, {
      accounts: [],
      agentIntentProfiles: [
        {
          profileId: PROFILE_ID,
          displayName: "Bot",
          description: "Reads secrets.",
          source: "openclaw",
          environment: "staging",
          bffBaseUrl: "https://global.api.stg.ledger-test.com/agent-intent",
          publicKey: this.credentials.pubkey.toUpperCase(),
          trustchainId: ROOT_ID,
          accountAccess: {
            mode: "direct-app16-key-reader",
            environment: "staging",
            trustchainId: ROOT_ID,
            applicationPath: ENROLLED_APP16_PATH,
          },
          enrollmentExpiresAt: "2026-01-01T00:00:00.000Z",
          createdAt: "2026-01-01T00:00:00.000Z",
          ...patch,
        },
      ],
    });
  }

  async addMember(path: string, member: Uint8Array = this.agent.publicKey): Promise<void> {
    const owner = new SoftwareDevice(this.owner);
    this.tree = await this.tree.share(path, owner, member, "member", Permissions.OWNER);
  }

  /** Grants a section whose key was never published to the agent. */
  async grantWithoutKey(id: string): Promise<void> {
    const section = await new CommandStream()
      .edit()
      .derive(DerivationPath.toIndexArray(sectionPath(id)))
      .addMember("member", this.agent.publicKey, Permissions.OWNER, false)
      .issue(new SoftwareDevice(this.owner), this.tree, await this.tree.getRoot().getRootHash());
    this.tree = this.tree.update(section);
  }

  corruptSignature(path: string): void {
    const stream = this.tree.getChild(path);
    if (!stream) throw new Error(`No stream at ${path}`);
    stream.blocks[0].signature[10] ^= 1;
  }

  async close(path: string): Promise<void> {
    this.tree = await this.tree.close(path, new SoftwareDevice(this.owner));
  }

  async rotateLedgerSyncKey(): Promise<void> {
    await this.close(this.app16Path);
    this.app16Path = "m/0'/16'/1'";
    await this.addMember(this.app16Path);
  }

  async grant(id: string, payload?: unknown): Promise<void> {
    await this.addMember(sectionPath(id));
    if (payload !== undefined) await this.storeText(id, JSON.stringify(payload));
  }

  async storeText(id: string, text: string): Promise<void> {
    this.blobs.set(sectionPath(id), await this.encrypt(sectionPath(id), text));
  }

  storeRaw(id: string, blob: string): void {
    this.blobs.set(sectionPath(id), blob);
  }

  async ledgerSyncDocument(text?: string): Promise<string> {
    const blobs = Object.fromEntries(
      [...this.blobs].map(([path, ciphertext]) => [path, { version: 1, ciphertext }]),
    );
    const document = { accounts: [], agentSecretsDev: { schemaVersion: 1, blobs } };
    return this.encrypt(this.app16Path, text ?? JSON.stringify(document));
  }

  cleanup(): void {
    this.server.stop();
    rmSync(this.stateHome, { recursive: true, force: true });
  }

  private async encrypt(path: string, text: string): Promise<string> {
    const owner = new SoftwareDevice(this.owner);
    const key = await owner.readKey(this.tree, DerivationPath.toIndexArray(path));
    const encrypted = await crypto.encryptUserData(key.slice(0, 32), deflateSync(text));
    return Buffer.from(encrypted).toString("base64");
  }

  private routes(): Route[] {
    return [
      { match: /.*/, response: null, onRequest: request => this.answer(new URL(request.url)) },
    ];
  }

  private async answer(url: URL): Promise<Response> {
    this.requests.push(url);
    const intercepted = this.intercept(url);
    if (intercepted) return intercepted;
    const path = url.searchParams.get("path") ?? "";
    switch (url.pathname) {
      case "/v1/challenge":
        return Response.json(CHALLENGE_RESPONSE);
      case "/v1/authenticate":
      case "/v1/refresh":
        return Response.json({
          access_token: "token",
          permissions: { [ROOT_ID]: { [this.app16Path]: "fffffffb" } },
        });
      case `/v1/trustchain/${ROOT_ID}`:
        return Response.json(this.tree.serialize());
      case "/atomic/v1/agent-secrets":
        return cloudSyncDocument(this.blobs.get(path));
      case "/atomic/v1/live":
        return cloudSyncDocument(
          path === this.app16Path ? await this.ledgerSyncDocument() : undefined,
        );
      default:
        return new Response("not found", { status: 404 });
    }
  }
}

export function cloudSyncDocument(payload: string | undefined): Response {
  return Response.json(
    payload === undefined
      ? { status: "no-data" }
      : { status: "out-of-sync", version: 1, payload, date: "2026-01-01T00:00:00.000Z" },
  );
}
