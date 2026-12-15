import type { z } from "zod";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import {
  AccountReceiveSchema,
  AccountReceivesStateSchema,
  initialAccountReceivesState,
} from "./schema";
import { mockAccountReceive } from "./schema.mock";

const receiveWith = (verification: unknown) => ({ address: "0x1", verification });

const issuePaths = (result: { error?: z.ZodError }) => result.error?.issues.map(i => i.path);

describe("AccountReceiveSchema", () => {
  it("should accept an address the device confirms by deriving it", () => {
    const receive = {
      address: "0x1",
      verification: { type: "address", path: "m/44h/60h/0h/0/0", address: "0x1" },
    };
    expect(AccountReceiveSchema.parse(receive)).toEqual(receive);
  });

  it("should accept a device showing another address than the receive address", () => {
    expect(
      mockAccountReceive({
        address: "ldg::1220ab",
        verification: {
          type: "address",
          path: "m/44h/6767h/0h/0h/0h",
          address: "canton_9f3c",
        },
      }),
    ).toMatchObject({ address: "ldg::1220ab", verification: { address: "canton_9f3c" } });
  });

  it("should accept a device confirming the key that controls the account", () => {
    expect(
      mockAccountReceive({
        address: "0.0.1234",
        verification: {
          type: "publicKey",
          path: "m/44h/3030h/0h/0h/0h",
          publicKey: "302a",
        },
      }),
    ).toMatchObject({ verification: { type: "publicKey", publicKey: "302a" } });
  });

  it("should accept an address the device is given to confirm", () => {
    expect(
      mockAccountReceive({
        address: "3kBx2h",
        verification: {
          type: "addressConfirmation",
          path: "m/1105h/0h/0h/0h/0h/0h",
          address: "3kBx2h",
        },
      }),
    ).toMatchObject({ verification: { type: "addressConfirmation" } });
  });

  it("should accept a shielded address next to the transparent one", () => {
    const shielded = {
      address: "u1shielded",
      verification: {
        type: "shieldedAddress" as const,
        path: "m/32h/133h/0h",
        address: "u1shielded",
      },
    };
    expect(mockAccountReceive({ address: "t1transparent", shielded })).toMatchObject({
      address: "t1transparent",
      shielded,
    });
  });

  it("should accept an address its senders can attach a tag to", () => {
    expect(mockAccountReceive({ address: "r1", memo: { type: "tag" } })).toMatchObject({
      memo: { type: "tag" },
    });
  });

  it("should accept a memo on the shielded address alone", () => {
    const receive = mockAccountReceive({
      address: "t1",
      shielded: { address: "u1", memo: { type: "text" } },
    });
    expect(receive.memo).toBeUndefined();
    expect(receive.shielded).toMatchObject({ memo: { type: "text" } });
  });

  it("should reject a memo type it does not know", () => {
    const result = AccountReceiveSchema.safeParse({ address: "r1", memo: { type: "sometimes" } });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([["memo", "type"]]);
  });

  it("should accept an address the device cannot confirm", () => {
    expect(mockAccountReceive({ address: "0x1", verification: undefined })).toEqual({
      address: "0x1",
    });
  });

  it("should read a legacy hardened marker of the verification path as h", () => {
    expect(
      mockAccountReceive({
        address: "0x1",
        verification: { type: "address", path: "m/44'/60'/0'/0/0", address: "0x1" },
      }),
    ).toMatchObject({ verification: { path: "m/44h/60h/0h/0/0" } });
  });

  it("should reject a verification path that is not a BIP32 path", () => {
    const result = AccountReceiveSchema.safeParse(
      receiveWith({ type: "address", path: "44/60", address: "0x1" }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([["verification", "path"]]);
  });

  it("should reject a public key verification without a key", () => {
    const result = AccountReceiveSchema.safeParse(
      receiveWith({ type: "publicKey", path: "m/44h/0h", publicKey: "" }),
    );
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([["verification", "publicKey"]]);
  });

  it("should reject a receive without an address", () => {
    const result = AccountReceiveSchema.safeParse({});
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([["address"]]);
  });
});

describe("AccountReceivesStateSchema", () => {
  const accountUUID = computeAccountUUID(mockAddressAccountDescriptor());
  const entry = { revision: 0, receive: { address: "0x1" } };

  it("should accept an empty initial state", () => {
    expect(AccountReceivesStateSchema.parse(initialAccountReceivesState)).toEqual({});
  });

  it("should accept a receive keyed by an AccountUUID", () => {
    const stored = { [accountUUID]: entry };
    expect(AccountReceivesStateSchema.parse(stored)).toEqual(stored);
  });

  it("should reject a key that is not an AccountUUID", () => {
    const result = AccountReceivesStateSchema.safeParse({ nope: entry });
    expect(result.success).toBe(false);
    expect(issuePaths(result)).toEqual([["nope"]]);
  });
});
