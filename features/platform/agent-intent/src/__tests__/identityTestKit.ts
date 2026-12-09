import type {
  MemberCredentials,
  Trustchain,
  TrustchainMember,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { configureStore } from "@reduxjs/toolkit";
import type { App18IdentityDependencies } from "../identity/resolveApp18Identity";
import type { RecoveredApp18Identity } from "../ports/identityStore";
import type { TrustchainStreamView } from "../ports/trustchain";
import agentIntentIdentityReducer, {
  AGENT_INTENT_IDENTITY_KEY,
  type App18Identity,
} from "@domain/entity-agent-intent-identity";

export const PUBKEY = `02${"a".repeat(64)}`;
export const OTHER_PUBKEY = `03${"b".repeat(64)}`;
export const GENERATED_PUBKEY = `02${"c".repeat(64)}`;

export function buildCredentials(overrides: Partial<MemberCredentials> = {}): MemberCredentials {
  return { pubkey: PUBKEY, privatekey: "1".repeat(64), ...overrides };
}

export function namedError(name: string, message = "failure"): Error {
  return Object.assign(new Error(message), { name });
}

export function buildMember(overrides: Partial<TrustchainMember> = {}): TrustchainMember {
  return { id: PUBKEY, name: "Ledger Wallet", permissions: 0x03, ...overrides };
}

export function buildStream(members: TrustchainMember[] = [buildMember()]): TrustchainStreamView {
  return { path: "m/0'/18'/0'", members, closed: false };
}

export function createIdentityReduxStore() {
  return configureStore({ reducer: { [AGENT_INTENT_IDENTITY_KEY]: agentIntentIdentityReducer } });
}

export function createDependencies() {
  const store = {
    load: jest.fn<Promise<RecoveredApp18Identity | undefined>, []>().mockResolvedValue(undefined),
    savePending: jest.fn<Promise<void>, [MemberCredentials]>().mockResolvedValue(undefined),
    saveComplete: jest.fn<Promise<void>, [App18Identity]>().mockResolvedValue(undefined),
    clear: jest.fn<Promise<void>, [MemberCredentials | "corrupt"]>().mockResolvedValue(undefined),
  };
  const trustchain = {
    initMemberCredentials: jest
      .fn<Promise<MemberCredentials>, []>()
      .mockResolvedValue(buildCredentials({ pubkey: GENERATED_PUBKEY })),
    restoreTrustchain: jest
      .fn<Promise<Trustchain>, [Trustchain, MemberCredentials]>()
      .mockImplementation(restored => Promise.resolve(restored)),
    getApplicationStream: jest
      .fn<
        Promise<TrustchainStreamView | undefined>,
        [Trustchain, MemberCredentials, { readonly ignorePermissionsChecks?: boolean }?]
      >()
      .mockResolvedValue(buildStream()),
  };
  const dependencies: App18IdentityDependencies = { store, trustchain };
  return { store, trustchain, dependencies };
}
