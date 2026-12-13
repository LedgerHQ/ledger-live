import BigNumber from "bignumber.js";
import {
  decodeRawData,
  decodeTransaction,
  getTronResources,
  isCanonicalTransferContractTx,
  isCanonicalTriggerSmartContractTx,
  signedTxBandwidth,
} from "./utils";

describe("decodeTransaction", () => {
  it("creates a TRX transaction in TronWeb format", async () => {
    const result = await decodeTransaction(
      "0a020ee522082e5fc67747a428af40f0e2ace4d3325a66080112620a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412310a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154198927ffb9f554dc4a453c64b2e553a02d6df514b18e80770fd9ca9e4d332",
    );

    expect(result).toEqual({
      // visible: true,
      txID: "477eaebbf508f7e2030f52917d34d264cfef5764d7f73eda582708e5762ceb25",
      raw_data: {
        contract: [
          {
            parameter: {
              value: {
                amount: 1000,
                owner_address: "41fd49eda0f23ff7ec1d03b52c3a45991c24cd440e",
                to_address: "4198927ffb9f554dc4a453c64b2e553a02d6df514b",
              },
              type_url: "type.googleapis.com/protocol.TransferContract",
            },
            type: "TransferContract",
          },
        ],
        ref_block_bytes: "0ee5",
        ref_block_hash: "2e5fc67747a428af",
        expiration: 1740477510000,
        timestamp: 1740477451901,
      },
      raw_data_hex:
        "0a020ee522082e5fc67747a428af40f0e2ace4d3325a66080112620a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412310a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154198927ffb9f554dc4a453c64b2e553a02d6df514b18e80770fd9ca9e4d332",
    });
  });

  it("creates a TRC10 transaction in TronWeb format", async () => {
    const result = await decodeTransaction(
      "0a0204472208f9107c334bf13f4a4080c68fbfd4325a730802126f0a32747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e736665724173736574436f6e747261637412390a0731303031333034121541b183301d6301fae224c6ab9b28b19b6d1625bf231a154198927ffb9f554dc4a453c64b2e553a02d6df514b206470a3fb8bbfd432",
    );

    expect(result).toEqual({
      // visible: true,
      txID: "db5ca128181ff7d8ab7b77d95c6a89e28325cae9066791182c6b8cb42200cfc9",
      raw_data: {
        contract: [
          {
            parameter: {
              value: {
                amount: 100,
                asset_name: "1001304",
                owner_address: "41b183301d6301fae224c6ab9b28b19b6d1625bf23",
                to_address: "4198927ffb9f554dc4a453c64b2e553a02d6df514b",
              },
              type_url: "type.googleapis.com/protocol.TransferAssetContract",
            },
            type: "TransferAssetContract",
          },
        ],
        ref_block_bytes: "0447",
        ref_block_hash: "f9107c334bf13f4a",
        expiration: 1740667872000,
        timestamp: 1740667813283,
      },
      raw_data_hex:
        "0a0204472208f9107c334bf13f4a4080c68fbfd4325a730802126f0a32747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e736665724173736574436f6e747261637412390a0731303031333034121541b183301d6301fae224c6ab9b28b19b6d1625bf231a154198927ffb9f554dc4a453c64b2e553a02d6df514b206470a3fb8bbfd432",
    });
  });

  it("creates a TRC20 transaction in TronWeb format", async () => {
    const result = await decodeTransaction(
      "0a02054a22089334553fd5c2cb624098abbfbfd4325aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154142a1e39aefa49290f2b3f9ed688d7cecf86cd6e02244a9059cbb00000000000000000000004115208ef33a926919ed270e2fa61367b2da3753da0000000000000000000000000000000000000000000000000000000000000032708de6bbbfd43290018094ebdc03",
    );

    expect(result).toEqual({
      // visible: true,
      txID: "a28a5946f7c805abf1ebaebd9832bdcbd8578c51a948e8cc1dff6a1c20f578ef",
      raw_data: {
        contract: [
          {
            parameter: {
              value: {
                data: "a9059cbb00000000000000000000004115208ef33a926919ed270e2fa61367b2da3753da0000000000000000000000000000000000000000000000000000000000000032",
                owner_address: "41fd49eda0f23ff7ec1d03b52c3a45991c24cd440e",
                contract_address: "4142a1e39aefa49290f2b3f9ed688d7cecf86cd6e0",
              },
              type_url: "type.googleapis.com/protocol.TriggerSmartContract",
            },
            type: "TriggerSmartContract",
          },
        ],
        ref_block_bytes: "054a",
        ref_block_hash: "9334553fd5c2cb62",
        expiration: 1740668655000,
        fee_limit: 1000000000,
        timestamp: 1740668597005,
      },
      raw_data_hex:
        "0a02054a22089334553fd5c2cb624098abbfbfd4325aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154142a1e39aefa49290f2b3f9ed688d7cecf86cd6e02244a9059cbb00000000000000000000004115208ef33a926919ed270e2fa61367b2da3753da0000000000000000000000000000000000000000000000000000000000000032708de6bbbfd43290018094ebdc03",
    });
  });

  it("surfaces a non-zero call_value on a TriggerSmartContract", async () => {
    const result = await decodeTransaction(
      "0a02054a22089334553fd5c2cb624098abbfbfd4325ab001081f12ab010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412760a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154142a1e39aefa49290f2b3f9ed688d7cecf86cd6e018012244a9059cbb00000000000000000000004115208ef33a926919ed270e2fa61367b2da3753da0000000000000000000000000000000000000000000000000000000000000032708de6bbbfd43290018094ebdc03",
    );

    expect(result.txID).toBe("65c90f8016ac47d1f2d42ef9dc4c2a76ed3c57592daaafc6d4d139ab39a06b1a");
    expect(result.raw_data.contract[0].parameter.value).toEqual({
      data: "a9059cbb00000000000000000000004115208ef33a926919ed270e2fa61367b2da3753da0000000000000000000000000000000000000000000000000000000000000032",
      owner_address: "41fd49eda0f23ff7ec1d03b52c3a45991c24cd440e",
      contract_address: "4142a1e39aefa49290f2b3f9ed688d7cecf86cd6e0",
      call_value: 1,
    });
  });

  it("surfaces authorities and a non-owner Permission_id", async () => {
    const result = await decodeTransaction(
      "0a028ed022087280df3dd121c50c40b0b4cfd1e9334a0812066163746976655ab001081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c562280270b092bac0e933900180c2d72f",
    );

    expect(result.raw_data.auths).toHaveLength(1);
    expect(result.raw_data.contract[0].Permission_id).toBe(2);
  });

  it("surfaces a memo and scripts", async () => {
    const result = await decodeTransaction(
      "0a028ed022087280df3dd121c50c40b0b4cfd1e933520268695aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56262010170b092bac0e933900180c2d72f",
    );

    expect(Buffer.from(result.raw_data.data).toString()).toBe("hi");
    expect(Array.from(result.raw_data.scripts)).toEqual([0x01]);
  });
});

const TRONIFY_PAYMENT_HEX =
  "0a028ed022087280df3dd121c50c40b0b4cfd1e9335aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f";

describe("decodeRawData", () => {
  const TRX_TRANSFER =
    "0a020ee522082e5fc67747a428af40f0e2ace4d3325a66080112620a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412310a1541fd49eda0f23ff7ec1d03b52c3a45991c24cd440e12154198927ffb9f554dc4a453c64b2e553a02d6df514b18e80770fd9ca9e4d332";
  const TRC20_TRANSFER =
    "0a020ee522082e5fc67747a428af40f0e2ace4d3325aad01081f12a8010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412730a154119e7e376e7c213b7e7e7e46cc70a5dd086daff2a121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2243a9059cbb000000000000000000000000aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa000000000000000000000000000000000000000000000000000000000f424070fd9ca9e4d33290018087a70e";

  it.each([
    ["a TRX transfer", TRX_TRANSFER],
    ["a TRC20 transfer", TRC20_TRANSFER],
  ])("decodes %s synchronously, as decodeTransaction does", async (_label, rawTx) => {
    const rawData = decodeRawData(rawTx);

    expect(rawData).not.toBeInstanceOf(Promise);
    expect(rawData).toEqual((await decodeTransaction(rawTx)).raw_data);
  });

  it("exposes the owner of a TRC20 transfer", () => {
    expect(decodeRawData(TRC20_TRANSFER).contract).toEqual([
      expect.objectContaining({
        type: "TriggerSmartContract",
        parameter: expect.objectContaining({
          value: expect.objectContaining({
            owner_address: "4119e7e376e7c213b7e7e7e46cc70a5dd086daff2a",
          }),
        }),
      }),
    ]);
  });

  it("decodes bytes with no contract to an empty contract list", () => {
    expect(decodeRawData("0a020ee5").contract).toEqual([]);
  });

  it("throws on bytes that are not a transaction", () => {
    expect(() => decodeRawData("ffff")).toThrow();
  });
});

describe("isCanonicalTriggerSmartContractTx", () => {
  it("accepts a payment Tronify built", () => {
    expect(isCanonicalTriggerSmartContractTx(TRONIFY_PAYMENT_HEX)).toBe(true);
  });

  it.each([
    ["an unknown field", TRONIFY_PAYMENT_HEX + "9a060400000000"],
    ["bytes after an end-group tag", TRONIFY_PAYMENT_HEX + "0c5a00"],
    [
      "an unknown field inside the TriggerSmartContract",
      "0a028ed022087280df3dd121c50c40b0b4cfd1e9335ab501081f12b0010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e7472616374127b0a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c5629a06040000000070b092bac0e933900180c2d72f",
    ],
  ])("rejects a payment carrying %s", (_label, rawDataHex) => {
    expect(isCanonicalTriggerSmartContractTx(rawDataHex)).toBe(false);
  });
});

const TRONIFY_TRX_PAYMENT_HEX =
  "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a67080112630a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412320a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d70d9c2bae5a534";

describe("isCanonicalTransferContractTx", () => {
  it("accepts a payment Tronify built", () => {
    expect(isCanonicalTransferContractTx(TRONIFY_TRX_PAYMENT_HEX)).toBe(true);
  });

  it.each([
    ["an unknown field", TRONIFY_TRX_PAYMENT_HEX + "9a060400000000"],
    ["an explicit zero fee_limit", TRONIFY_TRX_PAYMENT_HEX + "900100"],
    [
      "an unknown field inside the TransferContract",
      "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a69080112650a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412340a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d200170d9c2bae5a534",
    ],
    ["bytes the decoder throws on", "ff"],
    ["no bytes", ""],
    ["non-hex characters", "zz"],
    ["an odd number of hex digits", TRONIFY_TRX_PAYMENT_HEX + "0"],
  ])("rejects a payment carrying %s", (_label, rawDataHex) => {
    expect(isCanonicalTransferContractTx(rawDataHex)).toBe(false);
  });

  it("rejects a contract without a parameter", () => {
    const refBlockBytes = "0a02d825";
    const contractOfTypeOnly = "5a020801";

    expect(isCanonicalTransferContractTx(refBlockBytes + contractOfTypeOnly)).toBe(false);
  });
});

describe("decodeRawData of a contract provider and name", () => {
  it("exposes them, so a payment carrying them can be refused", () => {
    const withProviderAndName =
      "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a6d080112630a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412320a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d1a010122017870d9c2bae5a534";

    expect(decodeRawData(withProviderAndName).contract[0]).toMatchObject({
      provider: "01",
      ContractName: "78",
    });
    expect(decodeRawData(TRONIFY_TRX_PAYMENT_HEX).contract[0]).not.toHaveProperty("provider");
    expect(decodeRawData(TRONIFY_TRX_PAYMENT_HEX).contract[0]).not.toHaveProperty("ContractName");
  });
});

describe("signedTxBandwidth", () => {
  it("counts a 133-byte payment as 267, as the chain charged it", () => {
    expect(signedTxBandwidth(TRONIFY_TRX_PAYMENT_HEX)).toBe(267);
  });

  it.each([
    [127, 1 + 1 + 127 + 67 + 64],
    [128, 1 + 2 + 128 + 67 + 64],
    [16_384, 1 + 3 + 16_384 + 67 + 64],
  ])("counts the length prefix of %i bytes", (length, bandwidth) => {
    expect(signedTxBandwidth("00".repeat(length))).toBe(bandwidth);
  });

  it("refuses to size non-hex data", () => {
    expect(() => signedTxBandwidth("zz")).toThrow(
      "Cannot size a transaction from non-hex raw data",
    );
  });
});

const TRX_MAGNITUDE = 1_000_000; // Magnitude 6

describe("getTronResources", () => {
  const parameters = [
    {
      name: "empty",
      account: {},
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "delegated frozen bandwidth",
      account: {
        delegated_frozenV2_balance_for_bandwidth: 10 * TRX_MAGNITUDE,
      },
      expected: {
        delegatedFrozen: { bandwidth: { amount: new BigNumber(10_000_000) }, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 10,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "delegated frozen energy",
      account: {
        account_resource: {
          delegated_frozenV2_balance_for_energy: 11 * TRX_MAGNITUDE,
        },
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: { amount: new BigNumber(11_000_000) } },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 11,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozenV2 - ENERGY",
      account: {
        frozenV2: [
          {
            type: "ENERGY",
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozenV2 - ENERGY with amount",
      account: {
        frozenV2: [
          {
            type: "ENERGY",
            amount: 12 * TRX_MAGNITUDE,
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: { amount: new BigNumber(12_000_000) } },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 12,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozenV2 - TRON_POWER with amount",
      account: {
        frozenV2: [
          {
            type: "TRON_POWER",
            amount: 13 * TRX_MAGNITUDE,
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozenV2 - undefined type with amount",
      account: {
        frozenV2: [
          {
            amount: 14 * TRX_MAGNITUDE,
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: { amount: new BigNumber(14_000_000) }, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 14,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozen Legacy - Bandwidth empty",
      account: {
        frozen: [],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozen Legacy - Bandwidth with amount",
      account: {
        frozen: [
          {
            frozen_balance: 15 * TRX_MAGNITUDE,
            expire_time: 10,
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: {
          bandwidth: {
            amount: new BigNumber(15_000_000),
            expiredAt: new Date("1970-01-01T00:00:00.010Z"),
          },
          energy: undefined,
        },
        tronPower: 15,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "frozen Legacy - Energy",
      account: {
        account_resource: {
          frozen_balance_for_energy: {
            frozen_balance: 16 * TRX_MAGNITUDE,
            expire_time: 10,
          },
        },
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: {
          bandwidth: undefined,
          energy: {
            amount: new BigNumber(16_000_000),
            expiredAt: new Date("1970-01-01T00:00:00.010Z"),
          },
        },
        tronPower: 16,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
    {
      name: "UnfrozenV2",
      account: {
        unfrozenV2: [
          {
            type: "ENERGY",
            unfreeze_amount: 10 * TRX_MAGNITUDE,
            unfreeze_expire_time: 10,
          },
          {
            unfreeze_amount: 11 * TRX_MAGNITUDE,
            unfreeze_expire_time: 20,
          },
        ],
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: undefined,
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: {
          bandwidth: [
            {
              amount: new BigNumber(11_000_000),
              expireTime: new Date("1970-01-01T00:00:00.020Z"),
            },
          ],
          energy: [
            {
              amount: new BigNumber(10_000_000),
              expireTime: new Date("1970-01-01T00:00:00.010Z"),
            },
          ],
        },
      },
    },
    {
      name: "lastWithdrawnRewardDate",
      account: {
        latest_withdraw_time: 42,
      },
      expected: {
        delegatedFrozen: { bandwidth: undefined, energy: undefined },
        frozen: { bandwidth: undefined, energy: undefined },
        lastWithdrawnRewardDate: new Date("1970-01-01T00:00:00.042Z"),
        legacyFrozen: { bandwidth: undefined, energy: undefined },
        tronPower: 0,
        unFrozen: { bandwidth: [], energy: [] },
      },
    },
  ];

  it.each(parameters)("returns expected TronResources for $name", ({ account, expected }) => {
    const result = getTronResources(account);

    expect(result).toEqual(expected);
  });
});
