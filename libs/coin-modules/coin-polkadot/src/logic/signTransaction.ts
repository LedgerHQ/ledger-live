import { TypeRegistry } from "@polkadot/types";
import { hexToU8a, u8aConcat, u8aToHex } from "@polkadot/util";
import type { PolkadotCoinConfig } from "../config";
import polkadotAPI from "../network";
import type { CoreTransaction, CraftedPolkadotTransaction, TransactionPayloadInfo } from "../types";

export const signExtrinsic = async (
  unsigned: TransactionPayloadInfo,
  signature: any,
  registry: TypeRegistry,
): Promise<string> => {
  const extrinsic = registry.createType("Extrinsic", unsigned, {
    version: unsigned.version,
  });
  if (typeof signature === "string") {
    extrinsic.addSignature(
      unsigned.address,
      new Uint8Array(Buffer.from(signature, "hex")),
      unsigned as any,
    );
  } else {
    extrinsic.addSignature(unsigned.address, signature, unsigned as any);
  }
  return extrinsic.toHex();
};

export const fakeSignExtrinsic = async (
  unsigned: TransactionPayloadInfo,
  registry: TypeRegistry,
): Promise<string> => {
  const fakeSignature = u8aConcat(new Uint8Array([1]), new Uint8Array(64).fill(0x42));
  return signExtrinsic(unsigned, fakeSignature, registry);
};

function encodeIncludedInSignedData(unsigned: TransactionPayloadInfo): string {
  return (
    "0x" +
    unsigned.specVersion.slice(2) +
    unsigned.transactionVersion.slice(2) +
    unsigned.genesisHash.slice(2) +
    unsigned.blockHash.slice(2) +
    Buffer.from(unsigned.metadataHash).toString("hex")
  );
}

export async function resolveSignPayload(
  config: PolkadotCoinConfig,
  { unsigned, registry }: CoreTransaction,
  currencyId?: string,
): Promise<{
  unsigned: TransactionPayloadInfo;
  payload: Uint8Array;
  metadataBlob: string;
}> {
  const initialPayload = registry
    .createType("ExtrinsicPayload", unsigned, {
      version: unsigned.version,
    })
    .toU8a({
      method: true,
    });

  const callData = unsigned.method;
  const includedInSignedData = encodeIncludedInSignedData(unsigned);
  const callDataBytesLength = (callData.length - 2) / 2;
  const additionalSignedBytesLength = (includedInSignedData.length - 2) / 2;
  const extraBytes = initialPayload.subarray(
    callDataBytesLength,
    initialPayload.length - additionalSignedBytesLength,
  );
  const includedInExtrinsic = "0x" + Buffer.from(extraBytes).toString("hex");

  const { metadataHash } = await polkadotAPI.getMetadata(
    config,
    callData,
    includedInExtrinsic,
    includedInSignedData,
    currencyId,
  );

  const resolvedUnsigned: TransactionPayloadInfo = {
    ...unsigned,
    metadataHash: hexToU8a("0x01" + metadataHash.replace("0x", "")),
  };
  const finalIncludedInSignedData = encodeIncludedInSignedData(resolvedUnsigned);
  const payload = registry
    .createType("ExtrinsicPayload", resolvedUnsigned, {
      version: resolvedUnsigned.version,
    })
    .toU8a({
      method: true,
    });

  const { metadataBlob } = await polkadotAPI.getMetadata(
    config,
    callData,
    includedInExtrinsic,
    finalIncludedInSignedData,
    currencyId,
  );

  return {
    unsigned: resolvedUnsigned,
    payload,
    metadataBlob,
  };
}

export function serializeCraftedTransaction(
  unsigned: TransactionPayloadInfo,
  payload: Uint8Array,
  metadataBlob: string,
): string {
  const crafted: CraftedPolkadotTransaction = {
    unsigned: {
      ...unsigned,
      metadataHash: u8aToHex(unsigned.metadataHash),
    },
    payload: u8aToHex(payload),
    metadataBlob,
  };
  return JSON.stringify(crafted);
}

export function parseCraftedTransaction(serialized: string): {
  unsigned: TransactionPayloadInfo;
  payload: Uint8Array;
  metadataBlob: string;
} {
  const parsed: unknown = JSON.parse(serialized);
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("unsigned" in parsed) ||
    !("payload" in parsed) ||
    !("metadataBlob" in parsed) ||
    typeof parsed.payload !== "string" ||
    typeof parsed.metadataBlob !== "string" ||
    typeof parsed.unsigned !== "object" ||
    parsed.unsigned === null ||
    !("metadataHash" in parsed.unsigned) ||
    typeof parsed.unsigned.metadataHash !== "string"
  ) {
    throw new Error("Invalid crafted Polkadot transaction payload");
  }
  const crafted = parsed as CraftedPolkadotTransaction;
  return {
    unsigned: {
      ...crafted.unsigned,
      metadataHash: hexToU8a(crafted.unsigned.metadataHash),
    },
    payload: hexToU8a(crafted.payload),
    metadataBlob: crafted.metadataBlob,
  };
}
