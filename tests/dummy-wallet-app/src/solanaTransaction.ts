import {
  getBase58Decoder,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
} from "@solana/kit";

const base58 = getBase58Decoder();

export function decodeSolanaTransaction(bytes: Uint8Array) {
  const { messageBytes, signatures } = getTransactionDecoder().decode(bytes);
  const message = getCompiledTransactionMessageDecoder().decode(messageBytes);
  return {
    signatures: Object.values(signatures).map(signature => signature && base58.decode(signature)),
    message:
      message.version === 1
        ? message
        : {
            ...message,
            instructions: message.instructions.map(
              ({ programAddressIndex, accountIndices = [], data }) => ({
                programAddressIndex,
                accountIndices,
                data: base58.decode(data ?? new Uint8Array()),
              }),
            ),
          },
  };
}
