import {
  AddMember,
  type CommandStream,
  crypto,
  DerivationPath,
  SoftwareDevice,
  StreamTree,
} from "@ledgerhq/hw-ledger-key-ring-protocol";
import getApi from "@ledgerhq/ledger-key-ring-protocol/api";
import type { MemberCredentials, TrustchainSDK } from "@ledgerhq/ledger-key-ring-protocol/types";
import { convertLiveCredentialsToKeyPair } from "@ledgerhq/ledger-key-ring-protocol/utils";
import { v1CloudSyncKey } from "@features/platform-wallet-sync/legacy";
import {
  getCloudSyncApi,
  makeCipher,
  type APISyncResponse,
  type CloudSyncKey,
} from "@shared/cloud-sync";
import { z } from "zod";
import {
  requireEnrolledProfile,
  type EnrolledAgentIntentProfile,
} from "../agent-intent/enrolled-profile";
import { loadProfileIdentity } from "../agent-intent/profile-identity";
import { Session } from "../session/session-store";
import { createTestSeam } from "../shared/test-seam";
import { stripControlChars } from "../shared/ui";
import {
  AGENT_INTENT_TRUSTCHAIN_URLS,
  CLOUD_SYNC_API_URLS,
  LKRP_APPLICATION_ID,
} from "./constants";
import { createAgentLedgerSyncSdk } from "./lkrp-sdk";

const SECRET_SUBPATH_RE = /^(\d+)'\/(\d+)'$/;
const UNKNOWN_DATATYPE_MESSAGE = "Invalid value for: path parameter datatype";

type AvailableSecret = {
  id: string;
  status: "available";
  type: string;
  name: string;
  username?: string;
  keyName?: string;
  expiresOn?: string;
};
type UnavailableSecret = { id: string; status: "missing" | "unreadable" };

export type AgentSecretSummary = AvailableSecret | UnavailableSecret;
type AgentSecret = (AvailableSecret & { value?: string }) | UnavailableSecret;
type GrantedSection = { id: string; key: CloudSyncKey };
type AgentContext = {
  profile: EnrolledAgentIntentProfile;
  credentials: MemberCredentials;
  sdk: TrustchainSDK;
};
type ReadBlobs = (
  context: AgentContext,
  sections: readonly GrantedSection[],
) => Promise<(string | undefined)[]>;

export type AgentSecretSelector = { name: string } | { id: string };
export type OpenedAgentSecret = { value: Uint8Array; expiresOn?: string };

const envelopeSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  type: z.string().min(1),
  name: z.string().min(1),
  data: z.unknown(),
});
const loginSchema = z.object({ username: z.string(), password: z.string().min(1) });
const apiKeySchema = z.object({
  keyName: z.string().optional(),
  value: z.string().min(1),
  expiresOn: z.iso.date().optional().catch(undefined),
});

const collocatedDocumentSchema = z.object({
  agentSecretsDev: z
    .object({ schemaVersion: z.literal(1), blobs: z.record(z.string(), z.unknown()) })
    .optional(),
});
const collocatedBlobSchema = z.object({ ciphertext: z.string() });

/** Fails unless the agent is a member of the section, or of one above it. */
export async function readSectionKey(
  tree: StreamTree,
  path: string,
  credentials: MemberCredentials,
): Promise<Uint8Array> {
  const device = new SoftwareDevice(convertLiveCredentialsToKeyPair(credentials));
  const privateKeyAndChainCode = await device.readKey(tree, DerivationPath.toIndexArray(path));
  return privateKeyAndChainCode.slice(0, 32);
}

async function openKeyRingPath(tree: StreamTree): Promise<string | undefined> {
  const path = tree.getApplicationRootPath(LKRP_APPLICATION_ID);
  const keyRing = await tree.getChild(path)?.resolve();
  return keyRing && !keyRing.isClosed() ? path : undefined;
}

function latestSecretPaths(tree: StreamTree, keyRingPath: string): Map<string, string> {
  const parent = `${keyRingPath}/`;
  const latest = new Map<string, { path: string; generation: number }>();
  for (const path of Object.keys(tree.serialize())) {
    const match = path.startsWith(parent) && SECRET_SUBPATH_RE.exec(path.slice(parent.length));
    if (!match) continue;
    const [id, generation] = [match[1], Number(match[2])];
    const known = latest.get(id);
    if (!known || generation > known.generation) latest.set(id, { path, generation });
  }
  return new Map([...latest].map(([id, { path }]) => [id, path]));
}

function claimsMember(stream: CommandStream, member: string): boolean {
  return stream.blocks
    .flatMap(({ commands }) => commands)
    .some(command => command instanceof AddMember && crypto.to_hex(command.publicKey) === member);
}

export async function discoverSections(
  tree: StreamTree,
  rootId: string,
  credentials: MemberCredentials,
): Promise<{ granted: GrantedSection[]; brokenIds: string[] }> {
  const agent = credentials.pubkey.toLowerCase();
  const granted: GrantedSection[] = [];
  const brokenIds: string[] = [];
  const keyRingPath = await openKeyRingPath(tree);
  if (!keyRingPath) return { granted, brokenIds };
  for (const [id, path] of latestSecretPaths(tree, keyRingPath)) {
    const stream = tree.getChild(path);
    if (!stream || !claimsMember(stream, agent)) continue;
    try {
      const section = await stream.resolve();
      if (section.isClosed()) continue;
      if (!section.getMembersData().some(member => member.id.toLowerCase() === agent)) continue;
      const sectionKey = await readSectionKey(tree, path, credentials);
      granted.push({
        id,
        key: {
          rootId,
          path,
          encrypt: data => Promise.try(() => crypto.encryptUserData(sectionKey, data)),
          decrypt: data => Promise.try(() => crypto.decryptUserData(sectionKey, data)),
        },
      });
    } catch {
      brokenIds.push(id);
    }
  }
  return { granted, brokenIds };
}

function payloadOf(response: APISyncResponse): string | undefined {
  if (response.status === "no-data") return undefined;
  if (response.status === "out-of-sync") return response.payload;
  throw new Error("The Cloud Sync backend answered without the requested document.");
}

function isUnknownDatatype(e: unknown): boolean {
  return (
    e instanceof Error &&
    e.name === "CloudSyncHttpError" &&
    (e as { status?: number }).status === 400 &&
    e.message.startsWith(UNKNOWN_DATATYPE_MESSAGE)
  );
}

const readApp17Blobs: ReadBlobs = async ({ profile, credentials, sdk }, sections) => {
  const api = getCloudSyncApi(CLOUD_SYNC_API_URLS[profile.environment]);
  try {
    const responses = await sdk.withAuth(
      agentTrustchain(profile),
      credentials,
      jwt =>
        Promise.all(sections.map(({ key }) => api.fetchData(jwt, "agent-secrets", undefined, key))),
      "cache",
      true,
    );
    return responses.map(payloadOf);
  } catch (e) {
    if (isUnknownDatatype(e)) {
      throw new Error("Agent secrets are not available yet.", { cause: e });
    }
    throw e;
  }
};

const readCollocatedBlobs: ReadBlobs = async ({ profile, credentials, sdk }, sections) => {
  const { accountAccess } = profile;
  if (!accountAccess) {
    throw new Error(
      `Agent Intent profile "${profile.profileId}" was enrolled without Ledger Sync account ` +
        "access, which app16-collocated storage needs. Enroll a new profile that shares it.",
    );
  }
  const api = getCloudSyncApi(CLOUD_SYNC_API_URLS[profile.environment]);
  const { trustchainId: rootId, applicationPath } = accountAccess;
  const ledgerSync = await sdk
    .restoreTrustchain({ rootId, applicationPath, walletSyncEncryptionKey: "" }, credentials)
    .catch((e: unknown) => {
      if (!(e instanceof Error) || e.name !== "TrustchainEjected") throw e;
      throw new Error(
        `Agent "${profile.profileId}" no longer has Ledger Sync access, which app16-collocated ` +
          "storage needs.",
        { cause: e },
      );
    });
  const key = v1CloudSyncKey(sdk, ledgerSync);
  const payload = payloadOf(
    await sdk.withAuth(ledgerSync, credentials, jwt => api.fetchData(jwt, "live", undefined, key)),
  );
  const blobs = payload !== undefined ? await decodeCollocatedBlobs(key, payload) : {};
  return sections.map(({ key: { path } }) => {
    if (!(path in blobs)) return undefined;
    const blob = collocatedBlobSchema.safeParse(blobs[path]);
    return blob.success ? blob.data.ciphertext : "";
  });
};

async function decodeCollocatedBlobs(
  key: CloudSyncKey,
  payload: string,
): Promise<Record<string, unknown>> {
  try {
    const document = collocatedDocumentSchema.parse(await makeCipher(key).decrypt(payload));
    return document.agentSecretsDev?.blobs ?? {};
  } catch {
    // The original error can quote the decrypted document.
    throw new Error("The Ledger Sync document that holds the agent secrets could not be read.");
  }
}

const BLOB_READERS = { app17: readApp17Blobs, "app16-collocated": readCollocatedBlobs };

function selectBlobReader(): ReadBlobs {
  const storage = process.env.WALLET_CLI_AGENT_SECRETS_STORAGE ?? "app17";
  if (storage !== "app17" && storage !== "app16-collocated") {
    throw new Error(
      "Invalid WALLET_CLI_AGENT_SECRETS_STORAGE: expected app17 or app16-collocated.",
    );
  }
  return BLOB_READERS[storage];
}

function parseSecret(id: string, payload: unknown): AgentSecret {
  const { type, name, data } = envelopeSchema.extend({ id: z.literal(id) }).parse(payload);
  const summary = { id, status: "available", type, name } as const;
  if (type === "login") {
    const { username, password } = loginSchema.parse(data);
    return { ...summary, username, value: password };
  }
  if (type === "api_key") {
    return { ...summary, ...apiKeySchema.parse(data) };
  }
  return summary;
}

async function decodeSecret(
  { id, key }: GrantedSection,
  blob: string | undefined,
): Promise<AgentSecret> {
  if (blob === undefined) return { id, status: "missing" };
  try {
    return parseSecret(id, await makeCipher(key).decrypt(blob));
  } catch {
    // Dropped, not reported: a JSON parse error quotes the plaintext.
    return { id, status: "unreadable" };
  }
}

// `withAuth` reads only `rootId` when its permission check is off.
function agentTrustchain(profile: EnrolledAgentIntentProfile) {
  return { rootId: profile.trustchainId, applicationPath: "", walletSyncEncryptionKey: "" };
}

function toAccessError(profileId: string, e: unknown): unknown {
  if (!(e instanceof Error)) return e;
  if (e.name === "TrustchainEjected") {
    return new Error(
      `Agent "${profileId}" no longer has access to the Ledger Key Ring (it was removed).`,
      { cause: e },
    );
  }
  if (e.name === "TrustchainNotAllowed" || e.name === "TrustchainOutdated") {
    return new Error(
      `The backend refused agent "${profileId}" access to its secrets (${e.name}).`,
      {
        cause: e,
      },
    );
  }
  return e;
}

async function loadAgentSecrets(
  profileId: string,
  onlyIds?: ReadonlySet<string>,
): Promise<AgentSecret[]> {
  const readBlobs = selectBlobReader();
  const profile = requireEnrolledProfile(await Session.read(), profileId);
  const identity = await loadProfileIdentity(profile);
  const credentials = { pubkey: profile.publicKey, privatekey: identity.exportSecretKey() };
  const sdk = createAgentLedgerSyncSdk(profile.environment);
  const api = getApi(AGENT_INTENT_TRUSTCHAIN_URLS[profile.environment]);
  try {
    const streams = await sdk.withAuth(
      agentTrustchain(profile),
      credentials,
      jwt => api.getTrustchain(jwt, profile.trustchainId),
      "cache",
      true,
    );
    const { granted, brokenIds } = await discoverSections(
      StreamTree.deserialize(streams),
      profile.trustchainId,
      credentials,
    );
    const wanted = onlyIds ? granted.filter(({ id }) => onlyIds.has(id)) : granted;
    const blobs = wanted.length ? await readBlobs({ profile, credentials, sdk }, wanted) : [];
    const secrets = await Promise.all(wanted.map((section, i) => decodeSecret(section, blobs[i])));
    return [...secrets, ...brokenIds.map(id => ({ id, status: "unreadable" }) as const)];
  } catch (e) {
    throw toAccessError(profileId, e);
  }
}

function noMatchError(secrets: readonly AgentSecret[], selector: AgentSecretSelector): Error {
  if ("id" in selector) return new Error(`No granted secret has the id "${selector.id}".`);
  const unnamed = secrets.filter(secret => secret.status !== "available");
  const hint = unnamed.length
    ? ` The names of ${unnamed.length} granted secret(s) are unknown because they are missing or ` +
      `unreadable (ids: ${unnamed.map(({ id }) => id).join(", ")}).`
    : "";
  return new Error(`No granted secret is named "${selector.name}".${hint}`);
}

function selectSecret(secrets: readonly AgentSecret[], selector: AgentSecretSelector): AgentSecret {
  const matches = secrets.filter(secret =>
    "id" in selector
      ? secret.id === selector.id
      : secret.status === "available" && secret.name === selector.name,
  );
  if (matches.length > 1) {
    throw new Error(
      `Several granted secrets match (ids: ${matches.map(({ id }) => id).join(", ")}). ` +
        "Pass --id instead of --secret to choose one.",
    );
  }
  const [match] = matches;
  if (!match) throw noMatchError(secrets, selector);
  return match;
}

function requireValue(secret: AgentSecret): { value: string; expiresOn?: string } {
  if (secret.status !== "available") {
    const reason =
      secret.status === "missing"
        ? "it was granted but nothing is stored for it"
        : "its key or stored data is corrupt or invalid";
    throw new Error(`Secret ${secret.id} is ${secret.status}: ${reason}.`);
  }
  if (secret.value === undefined) {
    throw new Error(
      `Secret ${secret.id} has the unsupported type "${stripControlChars(secret.type)}".`,
    );
  }
  return { value: secret.value, expiresOn: secret.expiresOn };
}

export async function listAgentSecrets(profileId: string): Promise<AgentSecretSummary[]> {
  const secrets = await loadAgentSecrets(profileId);
  return secrets.map(secret => {
    if (secret.status !== "available") return secret;
    const { value: _value, ...summary } = secret;
    return summary;
  });
}

async function readAgentSecrets(
  profileId: string,
  selectors: readonly AgentSecretSelector[],
): Promise<OpenedAgentSecret[]> {
  const ids = selectors.flatMap(selector => ("id" in selector ? [selector.id] : []));
  const onlyIds = ids.length === selectors.length ? new Set(ids) : undefined;
  const secrets = await loadAgentSecrets(profileId, onlyIds);
  const selected = selectors.map(selector => requireValue(selectSecret(secrets, selector)));
  return selected.map(({ value, expiresOn }) => ({
    value: new TextEncoder().encode(value),
    expiresOn,
  }));
}

const resolver = createTestSeam(readAgentSecrets);

/** @internal Test seam: replaces `resolveAgentSecrets`; `null` restores the real one. */
export const _setTestResolveAgentSecrets = resolver.set;

export const resolveAgentSecrets: typeof readAgentSecrets = (profileId, selectors) =>
  resolver.get()(profileId, selectors);
