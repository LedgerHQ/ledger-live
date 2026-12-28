import {
  KeyAlgorithm,
  NativeTransferBuilder,
  PrivateKey,
  PublicKey,
  Transaction as CasperTransaction,
} from "casper-js-sdk";

export type MockSignedTransaction = {
  unsignedTx: string;
  publicKey: string;
  taggedSignature: string;
  untaggedSignature: string;
  wrongKeypairSignature: string;
};

const buildUnsignedTransferTx = (sender: PublicKey, recipient: PublicKey): CasperTransaction =>
  new NativeTransferBuilder()
    .from(sender)
    .target(recipient)
    .amount("25000000000")
    .id(1)
    .chainName("casper-net-1")
    .payment(100_000_000)
    .build();

// Built via casper-js-sdk's own builder and signing path, not hand-written JSON, so a bad
// hash/payload pair can't fail validate() for the wrong reason.
export const createMockSignedTransaction = (): MockSignedTransaction => {
  const sender = PrivateKey.generate(KeyAlgorithm.SECP256K1);
  const recipient = PrivateKey.generate(KeyAlgorithm.SECP256K1);
  const impostor = PrivateKey.generate(KeyAlgorithm.SECP256K1);

  const unsignedTx = JSON.stringify(
    buildUnsignedTransferTx(sender.publicKey, recipient.publicKey).toJSON(),
  );

  const signedBySender = CasperTransaction.fromJSON(unsignedTx);
  signedBySender.sign(sender);
  const taggedSignature = signedBySender.approvals[0].signature.toHex();

  const signedByImpostor = CasperTransaction.fromJSON(unsignedTx);
  signedByImpostor.sign(impostor);
  const wrongKeypairSignature = signedByImpostor.approvals[0].signature.toHex();

  return {
    unsignedTx,
    publicKey: sender.publicKey.toHex(),
    taggedSignature,
    untaggedSignature: taggedSignature.slice(2),
    wrongKeypairSignature,
  };
};
