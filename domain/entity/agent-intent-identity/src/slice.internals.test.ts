import { parsePersistedIdentityRecords } from "./slice.internals";
import { mockApp18Trustchain, mockMemberCredentials } from "./schema.mock";

const complete = { memberCredentials: mockMemberCredentials(), trustchain: mockApp18Trustchain() };
const pending = { memberCredentials: mockMemberCredentials(), trustchain: null };

describe("parsePersistedIdentityRecords", () => {
  it.each([undefined, null])("should read %p as an empty store", value => {
    expect(parsePersistedIdentityRecords(value)).toEqual({
      records: {},
      corrupt: {},
      preserved: {},
    });
  });

  it("should read the record of each environment", () => {
    expect(parsePersistedIdentityRecords({ production: complete, staging: pending })).toEqual({
      records: { production: complete, staging: pending },
      corrupt: {},
      preserved: {},
    });
  });

  it("should keep an environment it does not know as it was", () => {
    expect(parsePersistedIdentityRecords({ devnet: complete })).toEqual({
      records: {},
      corrupt: {},
      preserved: { devnet: complete },
    });
  });

  it("should drop the fields of a record it does not know", () => {
    const parsed = parsePersistedIdentityRecords({ production: { ...complete, extra: "x" } });

    expect(parsed.records.production).toEqual(complete);
  });

  it("should keep the fields of the trustchain it does not know", () => {
    const grown = { ...complete, trustchain: { ...complete.trustchain, version: 2 } };

    expect(parsePersistedIdentityRecords({ production: grown }).records.production).toEqual(grown);
  });

  it.each([
    [
      "a missing private key",
      { ...complete, memberCredentials: { pubkey: complete.memberCredentials.pubkey } },
    ],
    [
      "a short private key",
      { ...complete, memberCredentials: { ...mockMemberCredentials(), privatekey: "11ff" } },
    ],
    [
      "an upper-case public key",
      {
        ...complete,
        memberCredentials: { ...mockMemberCredentials(), pubkey: `02${"A".repeat(64)}` },
      },
    ],
    [
      "a non-hex private key",
      {
        ...complete,
        memberCredentials: { ...mockMemberCredentials(), privatekey: "z".repeat(64) },
      },
    ],
    [
      "an extra credentials field",
      { ...complete, memberCredentials: { ...mockMemberCredentials(), keyType: "x" } },
    ],
    [
      "a trustchain without a root",
      { ...complete, trustchain: { applicationPath: "m/0'/18'/0'" } },
    ],
    ["no trustchain field", { memberCredentials: mockMemberCredentials() }],
    ["a string", "ciphertext"],
  ])("should flag %s as corrupt and keep it as it was", (_label, production) => {
    expect(parsePersistedIdentityRecords({ production, staging: complete })).toEqual({
      records: { staging: complete },
      corrupt: { production: true },
      preserved: { production },
    });
  });

  it.each(["ciphertext", 42, true, [complete]])(
    "should flag every environment as corrupt when the value is %p",
    value => {
      expect(parsePersistedIdentityRecords(value)).toEqual({
        records: {},
        corrupt: { production: true, staging: true },
        preserved: {},
      });
    },
  );
});
