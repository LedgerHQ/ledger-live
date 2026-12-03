import path from "path";
import axios from "axios";
import fs from "fs/promises";
import { BigNumber } from "@ethersproject/bignumber";
import Transport from "@ledgerhq/hw-transport";
import { openTransportReplayer, RecordStore } from "@ledgerhq/hw-transport-mocker";
import { serialize as serializeTransaction, type Transaction } from "@ethersproject/transactions";
import { EthAppPleaseEnableContractData, EthAppTransactionSigningFailed } from "../../src/errors";
import SignatureCALEth from "../fixtures/SignatureCALEth";
import ledgerService from "../../src/services/ledger";
import Eth from "../../src/Eth";

const transaction: Transaction = {
  to: "0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2",
  nonce: 14,
  gasPrice: BigNumber.from("0x06a2bb7d00"),
  gasLimit: BigNumber.from("0x01512c"),
  value: BigNumber.from("0x00"),
  data: "0xa9059cbb00000000000000000000000082ec3523f8a722694ca217ebfd95efbcadad77ee000000000000000000000000000000000000000000000002b5e3af16b1880000",
  chainId: 1,
};
const txHex = serializeTransaction(transaction).slice(2);

describe("ERC20 dynamic cal", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  describe("ERC20 is not in local CAL", () => {
    it("shouldn't break if the dynamic CAL is malformed", async () => {
      jest.spyOn(axios, "get").mockImplementationOnce(async () => ({ data: { 123: "ok" } })); // malformed response. Should be a string but here returning an object imcompatible w/ buffer.from
      const apdusBuffer = await fs.readFile(
        path.resolve("./tests/fixtures/apdus/ERC20-KO.apdus"),
        "utf-8",
      );
      const transport = await openTransportReplayer(RecordStore.fromString(`${apdusBuffer}`));
      const resolutionConfig = { erc20: true };
      const resolution = await ledgerService.resolveTransaction(
        txHex,
        { cryptoassetsBaseURL: "working" },
        resolutionConfig,
      );

      const eth = new Eth(transport);

      const error = await eth.signTransaction("44'/60'/0'/0/0", txHex, resolution).catch(e => e);
      expect(error).toBeInstanceOf(EthAppPleaseEnableContractData);
      expect(error.name).toBe("EthAppPleaseEnableContractData");
      expect(error.message).toBe(
        "Please enable Blind signing or Contract data in the Ethereum app Settings (code: 0x6a80, blind signing: off)",
      );
    });

    it("should ask for blind sign if not in dynamic & local CAL", async () => {
      const apdusBuffer = await fs.readFile(
        path.resolve("./tests/fixtures/apdus/ERC20-KO.apdus"),
        "utf-8",
      );
      const transport = await openTransportReplayer(RecordStore.fromString(`${apdusBuffer}`));
      const resolutionConfig = { erc20: true };
      const resolution = await ledgerService.resolveTransaction(
        txHex,
        { cryptoassetsBaseURL: "notworking" },
        resolutionConfig,
      );

      const eth = new Eth(transport);

      const error = await eth.signTransaction("44'/60'/0'/0/0", txHex, resolution).catch(e => e);
      expect(error).toBeInstanceOf(EthAppPleaseEnableContractData);
      expect(error.name).toBe("EthAppPleaseEnableContractData");
      expect(error.message).toBe(
        "Please enable Blind signing or Contract data in the Ethereum app Settings (code: 0x6a80, blind signing: off)",
      );
      expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
      expect(error.statusCode).toBeUndefined();
    });

    describe("when the device answers 0x6a80 with blind signing already on or unknown", () => {
      const signWithFixture = async (fixture: string) => {
        const apdusBuffer = await fs.readFile(
          path.resolve(`./tests/fixtures/apdus/${fixture}`),
          "utf-8",
        );
        const transport = await openTransportReplayer(RecordStore.fromString(apdusBuffer));
        const resolution = await ledgerService.resolveTransaction(
          txHex,
          { cryptoassetsBaseURL: "notworking" },
          { erc20: true },
        );
        const eth = new Eth(transport);
        return eth.signTransaction("44'/60'/0'/0/0", txHex, resolution).catch(e => e);
      };

      it("doesn't point to the setting when blind signing is on", async () => {
        const error = await signWithFixture("ERC20-KO-blind-signing-on.apdus");

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error).not.toBeInstanceOf(EthAppPleaseEnableContractData);
        expect(error.statusWord).toBe(0x6a80);
        expect(error.statusCode).toBeUndefined();
        expect(error.blindSigningEnabled).toBe(true);
        expect(error.message).toBe(
          "The Ethereum app couldn't sign this transaction (code: 0x6a80, blind signing: on)",
        );
        expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
      });

      it("doesn't point to the setting when the configuration can't be read", async () => {
        const error = await signWithFixture("ERC20-KO-config-unreadable.apdus");

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error.blindSigningEnabled).toBeUndefined();
        expect(error.message).toBe(
          "The Ethereum app couldn't sign this transaction (code: 0x6a80, blind signing: unknown)",
        );
        expect(error.cause).toMatchObject({ statusCode: 0x6a80 });
      });

      it.each([
        ["without configuration bytes", "ERC20-KO-config-short.apdus"],
        ["with a three-byte configuration", "ERC20-KO-config-3-bytes.apdus"],
      ])("doesn't read the setting from a response %s", async (_name, fixture) => {
        const error = await signWithFixture(fixture);

        expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
        expect(error.name).toBe("EthAppTransactionSigningFailed");
        expect(error.blindSigningEnabled).toBeUndefined();
      });

      it("gives up on a configuration request the device never answers", async () => {
        class SilentOnConfiguration extends Transport {
          override exchange(apdu: Buffer, { abortTimeoutMs }: { abortTimeoutMs?: number } = {}) {
            if (apdu[1] === 0x04) return Promise.resolve(Buffer.from("6a80", "hex"));
            return new Promise<Buffer>((_resolve, reject) => {
              if (abortTimeoutMs) setTimeout(() => reject(new Error("aborted")), abortTimeoutMs);
            });
          }
        }
        jest.useFakeTimers();
        try {
          const eth = new Eth(new SilentOnConfiguration());
          let error: any;
          let settled = false;
          void eth
            .signTransaction("44'/60'/0'/0/0", txHex, null)
            .catch(e => e)
            .then(result => {
              error = result;
              settled = true;
            });

          await jest.advanceTimersByTimeAsync(3000);

          expect(settled).toBe(true);
          expect(error).toBeInstanceOf(EthAppTransactionSigningFailed);
          expect(error.blindSigningEnabled).toBeUndefined();
        } finally {
          jest.useRealTimers();
        }
      });
    });

    it("should be successfully signin transaction from dynamic CAL", async () => {
      const apdusBuffer = await fs.readFile(
        path.resolve("./tests/fixtures/apdus/ERC20-OK.apdus"),
        "utf-8",
      );
      const transport = await openTransportReplayer(RecordStore.fromString(`${apdusBuffer}`));
      const resolutionConfig = { erc20: true };
      const resolution = await ledgerService.resolveTransaction(
        txHex,
        { staticERC20Signatures: { 1: SignatureCALEth } },
        resolutionConfig,
      );
      const eth = new Eth(transport);
      const result = await eth.signTransaction("44'/60'/0'/0/0", txHex, resolution);

      expect(result).toMatchObject({
        v: "26",
        r: "006c000371dc04c5752287a9901b1fac4b069eb1410173db39c407ae725e4a6e",
        s: "4f445c94cc869f01e194478a3b876052716ae7676247664acec371b6e6ad16e4",
      });
    }, 10e3);
  });
});
