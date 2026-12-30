import assert from "node:assert/strict";
import test from "node:test";
import {
  base58ToHex,
  decodeTrxTransfer,
  encodeRentPaymentRawData,
  encodeTrxRentPaymentRawData,
  hexToBase58,
  isUsdtTransfer,
  recoverSignerHex,
  signedTransactionRawDataHex,
  signedTxBandwidth,
  tronTxId,
} from "./txA";

// A real Tronify rent payment broadcast on 2026-06-05 (coin-tron energyRent/index.test.ts), and the
// same payment re-encoded with a "hi" memo.
const JUNE_PAYMENT_HEX =
  "0a028ed022087280df3dd121c50c40b0b4cfd1e9335aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f";
const JUNE_PAYMENT_TX_ID = "26eea5f6072fdd5024596e2cbf9ea60653b996b813ab314eb8b66b44402caf80";
const JUNE_PAYMENT_WITH_MEMO_HEX =
  "0a028ed022087280df3dd121c50c40b0b4cfd1e933520268695aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f";

// Decoded once from JUNE_PAYMENT_HEX with coin-tron's decodeTransaction.
const JUNE_PAYMENT = {
  ownerHex: "41f71b647cb5b87f7393217111d80a909c2f7e1650",
  payeeHex: "4129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe",
  amountBaseUnits: 3_327_330n,
  refBlockBytes: "8ed0",
  refBlockHash: "7280df3dd121c50c",
  expiration: 1_780_703_550_000,
  timestamp: 1_780_667_550_000,
  feeLimit: 100_000_000,
};

test("re-encodes the June Tronify payment byte for byte", () => {
  const rawDataHex = encodeRentPaymentRawData(JUNE_PAYMENT);

  assert.equal(rawDataHex, JUNE_PAYMENT_HEX);
  assert.equal(tronTxId(rawDataHex), JUNE_PAYMENT_TX_ID);
});

test("tells a USDT transfer by its recipient and amount", () => {
  const { payeeHex, amountBaseUnits, ownerHex } = JUNE_PAYMENT;

  assert.equal(
    isUsdtTransfer({ rawDataHex: JUNE_PAYMENT_HEX, toHex: payeeHex, amountBaseUnits }),
    true,
  );
  assert.equal(
    isUsdtTransfer({ rawDataHex: JUNE_PAYMENT_HEX, toHex: ownerHex, amountBaseUnits }),
    false,
  );
  assert.equal(
    isUsdtTransfer({
      rawDataHex: JUNE_PAYMENT_HEX,
      toHex: payeeHex,
      amountBaseUnits: amountBaseUnits + 1n,
    }),
    false,
  );
  assert.equal(
    isUsdtTransfer({
      rawDataHex: JUNE_PAYMENT_HEX.slice(0, -100),
      toHex: payeeHex,
      amountBaseUnits,
    }),
    false,
  );
});

test("puts a memo in raw_data field 10", () => {
  assert.equal(
    encodeRentPaymentRawData({ ...JUNE_PAYMENT, memo: "hi" }),
    JUNE_PAYMENT_WITH_MEMO_HEX,
  );
});

test("puts a permission id in the contract's field 5", () => {
  const contractStart = JUNE_PAYMENT_HEX.indexOf("5aae01");
  const contractEnd = contractStart + 6 + 0xae * 2;
  const expected =
    JUNE_PAYMENT_HEX.slice(0, contractStart) +
    "5ab001" +
    JUNE_PAYMENT_HEX.slice(contractStart + 6, contractEnd) +
    "2802" +
    JUNE_PAYMENT_HEX.slice(contractEnd);

  assert.equal(encodeRentPaymentRawData({ ...JUNE_PAYMENT, permissionId: 2 }), expected);
});

test("converts TRON addresses between base58check and hex", () => {
  assert.equal(base58ToHex("TYVnihygBiy6ZY4vYNzAcK9yMvAmYPhuVq"), JUNE_PAYMENT.ownerHex);
  assert.equal(base58ToHex("TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx"), JUNE_PAYMENT.payeeHex);
  assert.equal(hexToBase58(JUNE_PAYMENT.payeeHex), "TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYx");
});

test("rejects a base58 address with a bad checksum", () => {
  assert.throws(() => base58ToHex("TDii6vao7xyWg2rKPbCPWVRpSmne8xcqYy"), /checksum/);
});

test("reads raw_data back out of a signed transaction", () => {
  // raw_data is 211 bytes long: varint d3 01.
  const signedHex = `0ad301${JUNE_PAYMENT_HEX}1241${"ab".repeat(65)}`;

  assert.equal(signedTransactionRawDataHex(signedHex), JUNE_PAYMENT_HEX);
});

// A real Tronify TRX rent payment, as TronGrid serves it: tx d5126204…bb3d, block 88725579.
const MAINNET_TRX_PAYMENT_HEX =
  "0a02d825220899dc85f7b04269a340b8a6d0e5a5345a67080112630a2d747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e5472616e73666572436f6e747261637412320a1541484d54851263295961c3650e11e55f009425a4e712154129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe1898d85d70d9c2bae5a534";
const MAINNET_TRX_PAYMENT_TX_ID =
  "d512620457fe402aff8d103ad990782850a9617f58fc2c7d222c719b78efbb3d";
const MAINNET_TRX_PAYMENT_SIGNATURE =
  "432c171924af60f47ccc2bb441dc454fe1171a42df5c13ef39a6ffeb66f7309e1f1fb1ca8a7f3c655f48616f618f5ee8b89dc73506ea3ac935f58ef261c2ec6a01";
const MAINNET_TRX_PAYMENT = {
  ownerHex: "41484d54851263295961c3650e11e55f009425a4e7",
  payeeHex: JUNE_PAYMENT.payeeHex,
  amountBaseUnits: 1_535_000n,
  refBlockBytes: "d825",
  refBlockHash: "99dc85f7b04269a3",
  expiration: 1_796_851_635_000,
  timestamp: 1_796_851_278_169,
};

test("re-encodes a mainnet TRX rent payment byte for byte", () => {
  const rawDataHex = encodeTrxRentPaymentRawData(MAINNET_TRX_PAYMENT);

  assert.equal(rawDataHex, MAINNET_TRX_PAYMENT_HEX);
  assert.equal(rawDataHex.length / 2, 133);
  assert.equal(tronTxId(rawDataHex), MAINNET_TRX_PAYMENT_TX_ID);
  assert.equal(signedTxBandwidth(rawDataHex), 267);
});

test("reads the payer, payee and sun back out of a TRX transfer", () => {
  assert.deepEqual(decodeTrxTransfer(MAINNET_TRX_PAYMENT_HEX), {
    payerHex: MAINNET_TRX_PAYMENT.ownerHex,
    payeeHex: MAINNET_TRX_PAYMENT.payeeHex,
    amountBaseUnits: 1_535_000n,
  });
});

test("reads no TRX transfer out of a USDT payment or broken bytes", () => {
  assert.equal(decodeTrxTransfer(JUNE_PAYMENT_HEX), undefined);
  assert.equal(decodeTrxTransfer(MAINNET_TRX_PAYMENT_HEX.slice(0, -20)), undefined);
});

test("reads no TRX transfer out of hex with a dangling nibble or a non-hex tail", () => {
  assert.equal(decodeTrxTransfer(`${MAINNET_TRX_PAYMENT_HEX}0`), undefined);
  assert.equal(decodeTrxTransfer(`${MAINNET_TRX_PAYMENT_HEX}zz`), undefined);
});

test("recovers the payer from a mainnet payment's device signature", () => {
  assert.equal(
    recoverSignerHex(MAINNET_TRX_PAYMENT_HEX, MAINNET_TRX_PAYMENT_SIGNATURE),
    MAINNET_TRX_PAYMENT.ownerHex,
  );
});

test("recovers the same signer whether v is 0/1 or 27/28", () => {
  const v28 = `${MAINNET_TRX_PAYMENT_SIGNATURE.slice(0, 128)}1c`;

  assert.equal(recoverSignerHex(MAINNET_TRX_PAYMENT_HEX, v28), MAINNET_TRX_PAYMENT.ownerHex);
});

test("recovers the payer from the high-s twin of its signature, as java-tron does", () => {
  const order = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
  const s = BigInt(`0x${MAINNET_TRX_PAYMENT_SIGNATURE.slice(64, 128)}`);
  const highS = (order - s).toString(16).padStart(64, "0");
  const twin = `${MAINNET_TRX_PAYMENT_SIGNATURE.slice(0, 64)}${highS}00`;

  assert.equal(recoverSignerHex(MAINNET_TRX_PAYMENT_HEX, twin), MAINNET_TRX_PAYMENT.ownerHex);
});

test("recovers someone else, or no one, from a signature over other bytes or a malformed one", () => {
  const otherBytes = encodeTrxRentPaymentRawData({ ...MAINNET_TRX_PAYMENT, amountBaseUnits: 1n });

  assert.notEqual(
    recoverSignerHex(otherBytes, MAINNET_TRX_PAYMENT_SIGNATURE),
    MAINNET_TRX_PAYMENT.ownerHex,
  );
  assert.equal(recoverSignerHex(MAINNET_TRX_PAYMENT_HEX, "00"), undefined);
});
