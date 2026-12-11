import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import { AddressSchema, NetworkIdSchema } from "@domain/entity-network";
import { AccountIdSchema } from "./legacy/schema";
import { AccountsStateSchema, LegacyAccountEntrySchema, initialAccountsState } from "./schema";
import { mockAccountEntry } from "./schema.mock";
import {
  accountsSlice,
  legacyAccountsSynced,
  remoteAccountsAdded,
  remoteAccountsRemoved,
  remoteAccountsSynced,
} from "./slice";

const { reducer } = accountsSlice;
const {
  selectAccountDerivationTag,
  selectAccountEntries,
  selectAccountEntry,
  selectAccountLegacyId,
  selectAccountUUIDByAddress,
  selectAccountUUIDByLegacyId,
  selectAccountUUIDs,
} = accountsSlice.getSelectors();

const ethId = AccountIdSchema.parse("js:2:ethereum:0x71:");
const btcId = AccountIdSchema.parse("js:2:bitcoin:xpub:native_segwit");
const eth = LegacyAccountEntrySchema.parse(mockAccountEntry({ legacyId: ethId }));
const btc = LegacyAccountEntrySchema.parse(
  mockAccountEntry({ legacyId: btcId, descriptor: mockUtxoAccountDescriptor() }),
);
const remote = mockAccountEntry({
  legacyId: undefined,
  descriptor: mockUtxoAccountDescriptor({ path: "m/84h/0h/1h" }),
});

const withRemote = {
  ids: [remote.accountUUID],
  entities: { [remote.accountUUID]: remote },
  byLegacyId: {},
};

describe("accountsSlice", () => {
  it("starts empty", () => {
    expect(reducer(undefined, { type: "init" })).toEqual(initialAccountsState);
  });

  it("stores the legacy accounts in their order, with their legacy id index", () => {
    const state = reducer(initialAccountsState, legacyAccountsSynced([btc, eth]));
    expect(AccountsStateSchema.safeParse(state).success).toBe(true);
    expect(selectAccountUUIDs(state)).toEqual([btc.accountUUID, eth.accountUUID]);
    expect(selectAccountEntry(state, eth.accountUUID)).toEqual(eth);
    expect(selectAccountUUIDByLegacyId(state, btcId)).toBe(btc.accountUUID);
  });

  it("drops a removed legacy account from the entities and the index", () => {
    const state = reducer(
      reducer(initialAccountsState, legacyAccountsSynced([btc, eth])),
      legacyAccountsSynced([btc]),
    );
    expect(selectAccountEntries(state)).toEqual([btc]);
    expect(selectAccountUUIDByLegacyId(state, ethId)).toBeUndefined();
  });

  it("keeps a remote-only account after the legacy ones", () => {
    const state = reducer(withRemote, legacyAccountsSynced([eth]));
    expect(selectAccountUUIDs(state)).toEqual([eth.accountUUID, remote.accountUUID]);
  });

  it("attaches a remote-only account once the legacy store holds it", () => {
    const local = { ...remote, legacyId: btcId };
    const state = reducer(withRemote, legacyAccountsSynced([local]));
    expect(selectAccountEntries(state)).toEqual([local]);
    expect(selectAccountUUIDByLegacyId(state, btcId)).toBe(remote.accountUUID);
  });

  it("selects the legacy id behind an account, none for a remote-only one", () => {
    const state = reducer(withRemote, legacyAccountsSynced([eth]));
    expect(selectAccountLegacyId(state, eth.accountUUID)).toBe(ethId);
    expect(selectAccountLegacyId(state, remote.accountUUID)).toBeUndefined();
  });

  it("adds remote-only accounts after the others, once each", () => {
    const synced = reducer(initialAccountsState, legacyAccountsSynced([eth]));
    const state = reducer(synced, remoteAccountsAdded([remote, remote]));
    expect(selectAccountUUIDs(state)).toEqual([eth.accountUUID, remote.accountUUID]);
    expect(reducer(state, legacyAccountsSynced([eth]))).toEqual(state);
  });

  it("removes remote-only accounts and keeps the legacy ones", () => {
    const state = reducer(
      reducer(withRemote, legacyAccountsSynced([eth])),
      remoteAccountsRemoved([remote.accountUUID, eth.accountUUID]),
    );
    expect(selectAccountEntries(state)).toEqual([eth]);
    expect(selectAccountUUIDByLegacyId(state, ethId)).toBe(eth.accountUUID);
  });

  it("sets the remote-only accounts exactly and keeps the legacy ones", () => {
    const other = mockAccountEntry({
      legacyId: undefined,
      descriptor: mockUtxoAccountDescriptor({ path: "m/84h/0h/2h" }),
    });
    const state = reducer(
      reducer(withRemote, legacyAccountsSynced([eth])),
      remoteAccountsSynced([other]),
    );
    expect(selectAccountEntries(state)).toEqual([eth, other]);
  });

  it("derives the derivation mode of an account from its descriptor path", () => {
    const taproot = mockAccountEntry({
      legacyId: undefined,
      descriptor: mockUtxoAccountDescriptor({ path: "m/86h/0h/0h" }),
    });
    const customPath = mockAccountEntry({
      legacyId: undefined,
      descriptor: mockUtxoAccountDescriptor({ path: "m/99h/0h/0h" }),
    });
    const unknownNetwork = mockAccountEntry({
      legacyId: undefined,
      descriptor: mockUtxoAccountDescriptor({ network: "unknown_chain", path: "m/84h/0h/0h" }),
    });
    const state = reducer(
      reducer(initialAccountsState, legacyAccountsSynced([btc, eth])),
      remoteAccountsAdded([taproot, customPath, unknownNetwork]),
    );

    expect(selectAccountDerivationTag(state, btc.accountUUID)).toBe("native segwit");
    expect(selectAccountDerivationTag(state, eth.accountUUID)).toBeNull();
    expect(selectAccountDerivationTag(state, taproot.accountUUID)).toBe("taproot");
    expect(selectAccountDerivationTag(state, customPath.accountUUID)).toBeNull();
    expect(selectAccountDerivationTag(state, unknownNetwork.accountUUID)).toBeNull();
    expect(selectAccountDerivationTag(state, remote.accountUUID)).toBeNull();
  });

  describe("selectAccountUUIDByAddress", () => {
    const ethereum = NetworkIdSchema.parse("ethereum");
    const ethAddress = AddressSchema.parse(eth.descriptor.key);
    const solanaAddress = AddressSchema.parse("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");
    const solana = mockAccountEntry({
      legacyId: undefined,
      descriptor: mockAddressAccountDescriptor({
        network: "solana",
        key: solanaAddress,
        path: "m/44h/501h/0h",
      }),
    });
    const state = reducer(
      reducer(initialAccountsState, legacyAccountsSynced([btc, eth])),
      remoteAccountsAdded([solana]),
    );

    it("finds the account of an address on its network", () => {
      expect(selectAccountUUIDByAddress(state, ethereum, ethAddress)).toBe(eth.accountUUID);
      expect(
        selectAccountUUIDByAddress(state, NetworkIdSchema.parse("solana"), solanaAddress),
      ).toBe(solana.accountUUID);
    });

    it("ignores the case of a hex address and of the network", () => {
      expect(
        selectAccountUUIDByAddress(
          state,
          NetworkIdSchema.parse("Ethereum"),
          AddressSchema.parse(ethAddress.toLowerCase()),
        ),
      ).toBe(eth.accountUUID);
    });

    it("keeps the case of a base58 address", () => {
      expect(
        selectAccountUUIDByAddress(
          state,
          NetworkIdSchema.parse("solana"),
          AddressSchema.parse(solanaAddress.toLowerCase()),
        ),
      ).toBeUndefined();
    });

    it("finds nothing on another network or for an address the user does not have", () => {
      expect(
        selectAccountUUIDByAddress(state, NetworkIdSchema.parse("polygon"), ethAddress),
      ).toBeUndefined();
      expect(selectAccountUUIDByAddress(state, ethereum, solanaAddress)).toBeUndefined();
    });

    it("finds nothing for an address no account key can be", () => {
      expect(
        selectAccountUUIDByAddress(state, ethereum, AddressSchema.parse(`${ethAddress} `)),
      ).toBeUndefined();
    });

    it("does not match a key that belongs to an account of another type", () => {
      expect(
        selectAccountUUIDByAddress(
          state,
          NetworkIdSchema.parse("bitcoin"),
          AddressSchema.parse(btc.descriptor.key),
        ),
      ).toBeUndefined();
    });
  });
});
