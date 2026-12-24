import { types as TyphonTypes, utils as TyphonUtils } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";
import { buildTransaction } from "./buildTransaction";
import {
  CardanoInvalidDRepId,
  CardanoMinAmountError,
  CardanoNotEnoughFunds,
  CardanoSyncRequired,
  CardanoVoteDelegationRequired,
} from "./errors";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import {
  ABSTAIN_VOTE_TARGET,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "./logic/voteTarget";
import {
  CARDANO_UTXO_MODEL_VERSION,
  type CardanoOperation,
  type CardanoDelegation,
  type Transaction,
} from "./types";
describe("buildTransaction", () => {
  const txPayload: Transaction = {
    family: "cardano",
    recipient:
      "addr_test1qz7jw975stagnvs00wsjny6y6gpazn86yvwcm2vy02j3up7mt68vuzvz4nzgs00x0shrgywvy674v6r2zcs8fxvvq27qfjq8np",
    amount: new BigNumber(2e6),
    mode: "send",
    poolId: undefined,
    protocolParams: getProtocolParamsFixture(),
  };

  it.each([undefined, CARDANO_UTXO_MODEL_VERSION + 1])(
    "refuses to build from utxos stored by model version %s, so none reaches the device",
    async utxoModelVersion => {
      const account = getCardanoAccountFixture({ delegation: undefined });
      account.cardanoResources.utxoModelVersion = utxoModelVersion;

      await expect(buildTransaction(account, txPayload)).rejects.toThrow(CardanoSyncRequired);
    },
  );

  describe("certificates", () => {
    it("should not add abstain when there is no delegation", async () => {
      // account with no delegation
      const account = getCardanoAccountFixture({ delegation: undefined });
      const transaction = await buildTransaction(account, txPayload);
      const certificates = transaction.getCertificates();
      expect(certificates).toEqual([]);
    });

    it("should not add abstain when there is no rewards", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          dRepHex: undefined,
          rewards: new BigNumber(0), // no rewards
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const certificates = transaction.getCertificates();
      expect(certificates).toEqual([]);
    });

    it("should not add abstain vote when dRepHex is present", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          dRepHex: "drepHex", // drepHex present
          rewards: new BigNumber(10e6),
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const certificates = transaction.getCertificates();
      expect(certificates).toEqual([]);
    });

    // The Conway rule ConwayWdrlNotDelegatedToDRep is enforced only over a transaction's withdrawal
    // set, so a send that does not touch the reward account is valid with zero certificates even
    // when rewards are unclaimed and no dRep is set. Injecting the cert here also breaks swaps (the
    // firmware swap policy denies num_certificates != 0).
    it("should not add an abstain vote on a send when rewards exist but no dRep is set", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          dRepHex: undefined, // drepHex absent
          rewards: new BigNumber(10e6), // rewards available
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const certificates = transaction.getCertificates();
      expect(certificates).toEqual([]);
    });
  });

  describe("withdrawals", () => {
    it("should not add withdrawal when there is no delegation", async () => {
      const account = getCardanoAccountFixture({ delegation: undefined });
      const transaction = await buildTransaction(account, txPayload);
      const withdrawals = transaction.getWithdrawals();
      expect(withdrawals.length).toBe(0);
    });

    it("should not add withdrawal if no rewards", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          rewards: new BigNumber(0), // no rewards
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const withdrawals = transaction.getWithdrawals();
      expect(withdrawals.length).toBe(0);
    });

    it("should not add withdrawal when dRepHex is absent", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          dRepHex: undefined, // drepHex absent
          rewards: new BigNumber(10e6), // rewards available
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const withdrawals = transaction.getWithdrawals();
      expect(withdrawals.length).toBe(0);
    });

    // A send must not silently sweep staking rewards either: the withdrawal changes the amount the
    // user (or a swap) agreed to, and the firmware swap policy denies num_withdrawals != 0.
    it("should not sweep rewards via a withdrawal on a send when delegated to a dRep", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          dRepHex: "drepHex", // drepHex present
          rewards: new BigNumber(10e6), // rewards available
        },
      });
      const transaction = await buildTransaction(account, txPayload);
      const withdrawals = transaction.getWithdrawals();
      expect(withdrawals.length).toBe(0);
    });

    it("should not sweep rewards via a withdrawal on a token send when delegated to a dRep", async () => {
      const policyId = "a".repeat(56);
      const assetName = "74657374";
      const tokenId = `cardano/native/${policyId}${assetName}`;
      const baseUtxos = getCardanoAccountFixture({ delegation: undefined }).cardanoResources.utxos;
      const tokenUtxos = baseUtxos.map(u => ({
        ...u,
        tokens: [{ policyId, assetName, amount: new BigNumber(1000) }],
      }));
      const account = getCardanoAccountFixture({
        delegation: { dRepHex: "drepHex", rewards: new BigNumber(10e6) },
        utxos: tokenUtxos,
      });
      account.cardanoResources.protocolParams = getProtocolParamsFixture();
      account.subAccounts = [
        {
          type: "TokenAccount",
          id: "token-account-1",
          token: { id: tokenId },
          balance: new BigNumber(1000),
        } as any,
      ];
      const transaction = await buildTransaction(account, {
        ...txPayload,
        subAccountId: "token-account-1",
        amount: new BigNumber(500),
      });
      expect(transaction.getWithdrawals().length).toBe(0);
    });
  });

  describe("send all (useAllAmount)", () => {
    const sendAllPayload: Transaction = {
      ...txPayload,
      amount: new BigNumber(0),
      useAllAmount: true,
    };

    it("sends the full balance minus a realistic fee, not the whole balance as fee (LIVE-33176)", async () => {
      // Fixture holds a single 100 ADA UTXO.
      const account = getCardanoAccountFixture({ delegation: undefined });
      account.cardanoResources.protocolParams = getProtocolParamsFixture();

      const transaction = await buildTransaction(account, sendAllPayload);

      const fee = transaction.getFee();
      // The real linear fee is well under 1 ADA; the dust-guard bug set it to the whole ~balance.
      expect(fee.lt(1e6)).toBe(true);

      const outputs = transaction.getOutputs();
      expect(outputs).toHaveLength(1);
      // Recipient receives balance − fee, and inputs balance outputs + fee exactly.
      expect(outputs[0].amount.plus(fee).toString()).toBe((100e6).toString());
    });

    it("throws CardanoMinAmountError when the balance is below the dust threshold and cannot be sent", async () => {
      const account = getCardanoAccountFixture({ delegation: undefined });
      account.cardanoResources.protocolParams = getProtocolParamsFixture();
      account.balance = new BigNumber(1e6);
      account.spendableBalance = new BigNumber(1e6);
      // A ~1 ADA balance: after fees the leftover is below the Babbage min-UTXO floor, so no valid
      // output can be created. The fix surfaces this clearly instead of folding it into the fee.
      account.cardanoResources.utxos = [
        { ...account.cardanoResources.utxos[0], amount: new BigNumber(1e6) },
      ];

      await expect(buildTransaction(account, sendAllPayload)).rejects.toBeInstanceOf(
        CardanoMinAmountError,
      );
    });
  });

  describe("undelegate transaction", () => {
    it("should build a undelegate transaction with correct deposit", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (3e6).toString(),
          rewards: new BigNumber(0),
        },
      });
      const txPayloadUndelegate: Transaction = {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "undelegate",
        poolId: undefined,
        protocolParams: getProtocolParamsFixture(),
      };
      const transaction = await buildTransaction(account, txPayloadUndelegate);
      const deregisterCertificate = transaction
        .getCertificates()
        .find(c => c.type === TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION) as
        | TyphonTypes.StakeKeyDeRegistrationCertificate
        | undefined;

      expect(deregisterCertificate!.cert.deposit.toString()).toBe(
        account.cardanoResources.delegation?.deposit,
      );
    });

    // Deregistering a stake key requires the account's rewards to be withdrawn in the same
    // transaction, so undelegate still sweeps them.
    it("should still sweep rewards via a withdrawal on undelegate when delegated to a dRep", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (2e6).toString(),
          dRepHex: "drepHex",
          rewards: new BigNumber(10e6),
        },
      });
      const transaction = await buildTransaction(account, {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "undelegate",
        poolId: undefined,
        protocolParams: getProtocolParamsFixture(),
      });
      expect(transaction.getWithdrawals().map(({ amount }) => amount)).toEqual([
        new BigNumber(10e6),
      ]);
    });

    it.each([
      ["cardano", TyphonTypes.NetworkId.MAINNET],
      ["cardano_testnet", TyphonTypes.NetworkId.TESTNET],
    ])("withdraws to a %s reward address", async (currencyId, networkId) => {
      const fixture = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (2e6).toString(),
          dRepHex: "drepHex",
          rewards: new BigNumber(10e6),
        },
      });
      const account = { ...fixture, currency: { ...fixture.currency, id: currencyId } };
      const transaction = await buildTransaction(account, {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "undelegate",
        poolId: undefined,
        protocolParams: getProtocolParamsFixture(),
      });
      const [withdrawal] = transaction.getWithdrawals();
      expect(withdrawal.rewardAccount.getNetworkId()).toBe(networkId);
    });

    const undelegateTx: Transaction = {
      family: "cardano",
      recipient: "",
      amount: new BigNumber(0),
      mode: "undelegate",
      poolId: undefined,
      protocolParams: getProtocolParamsFixture(),
    };

    it.each([
      ["no vote delegation", { dRepHex: undefined }],
      [
        "a retired DRep",
        {
          dRepHex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab",
          dRepRetired: true,
        },
      ],
    ])("should refuse to undelegate with rewards and %s", async (_name, vote) => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (2e6).toString(),
          rewards: new BigNumber(10e6),
          ...vote,
        },
      });

      await expect(buildTransaction(account, undelegateTx)).rejects.toBeInstanceOf(
        CardanoVoteDelegationRequired,
      );
    });

    it.each([
      ["no vote delegation", undefined],
      ["an Abstain vote", "2"],
    ])("should only deregister the key without rewards, with %s", async (_name, dRepHex) => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (2e6).toString(),
          rewards: new BigNumber(0),
          dRepHex,
        },
      });

      const transaction = await buildTransaction(account, undelegateTx);

      expect(transaction.getWithdrawals()).toEqual([]);
      expect(transaction.getCertificates().map(({ type }) => type)).toEqual([
        TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
      ]);
    });
  });

  it("refuses to undelegate without a UTXO, even when the rewards could pay the fee", async () => {
    const account = getCardanoAccountFixture({
      delegation: {
        status: true,
        deposit: (2e6).toString(),
        dRepHex: "2",
        rewards: new BigNumber(10e6),
      },
      utxos: [],
    });

    await expect(
      buildTransaction(account, { ...txPayload, mode: "undelegate" }),
    ).rejects.toBeInstanceOf(CardanoNotEnoughFunds);
  });

  describe("delegate transaction", () => {
    it("should build delegate transaction with stake key registration", async () => {
      const account = getCardanoAccountFixture({
        delegation: undefined, // stake key not registered
      });
      const txPayloadDelegate: Transaction = {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "delegate",
        poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
        protocolParams: getProtocolParamsFixture(),
      };

      const transaction = await buildTransaction(account, txPayloadDelegate);
      const registerCertificate = transaction
        .getCertificates()
        .find(c => c.type === TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION) as
        | TyphonTypes.StakeKeyRegistrationCertificate
        | undefined;

      expect(registerCertificate!.cert.deposit.toString()).toBe(
        transaction.protocolParams.stakeKeyDeposit.toString(),
      );
    });

    it("should build delegate transaction without stake key registration", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true, // stake key already registered
          deposit: (2e6).toString(),
          rewards: new BigNumber(0),
        },
      });
      const txPayloadDelegate: Transaction = {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "delegate",
        poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
        protocolParams: getProtocolParamsFixture(),
      };

      const transaction = await buildTransaction(account, txPayloadDelegate);
      const registerCertificate = transaction
        .getCertificates()
        .find(c => c.type === TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION) as
        | TyphonTypes.StakeKeyRegistrationCertificate
        | undefined;

      expect(registerCertificate).toBeUndefined();
    });

    it("should still add the abstain vote on delegate when rewards exist but no dRep is set", async () => {
      const account = getCardanoAccountFixture({
        delegation: {
          status: true,
          deposit: (2e6).toString(),
          dRepHex: undefined,
          rewards: new BigNumber(10e6),
        },
      });
      const transaction = await buildTransaction(account, {
        family: "cardano",
        recipient: "",
        amount: new BigNumber(0),
        mode: "delegate",
        poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
        protocolParams: getProtocolParamsFixture(),
      });
      const hasAbstain = transaction
        .getCertificates()
        .some(
          c =>
            c.type === TyphonTypes.CertificateType.VOTE_DELEGATION &&
            c.cert.dRep.type === TyphonTypes.DRepType.ABSTAIN,
        );
      expect(hasAbstain).toBe(true);
      expect(transaction.getWithdrawals()).toEqual([]);
    });

    describe("with rewards and a vote delegation", () => {
      const REWARDS = new BigNumber(10e6);
      const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
      const DREP_ID = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";
      const voteForDRep = {
        date: new Date("2026-09-21T18:17:19.000Z"),
        extra: { voteTarget: { type: "drep", dRepId: DREP_ID } },
      } as CardanoOperation;
      const activeDRep = {
        dRepHex: DREP_HEX,
        dRepRetired: false,
        dRepRegisteredAt: "2026-08-11T12:33:00.000Z",
      };

      const delegateToPool = (voteDelegation: Partial<CardanoDelegation>) =>
        buildTransaction(
          {
            ...getCardanoAccountFixture({
              delegation: {
                status: true,
                deposit: (2e6).toString(),
                rewards: REWARDS,
                ...voteDelegation,
              },
            }),
            operations: [voteForDRep],
          },
          {
            family: "cardano",
            recipient: "",
            amount: new BigNumber(0),
            mode: "delegate",
            poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
            protocolParams: getProtocolParamsFixture(),
          },
        );

      it.each<[string, Partial<CardanoDelegation>, BigNumber[]]>([
        ["withdraws the rewards with Always Abstain", { dRepHex: "2" }, [REWARDS]],
        ["withdraws the rewards with an active DRep", activeDRep, [REWARDS]],
        ["keeps the rewards with a retired DRep", { ...activeDRep, dRepRetired: true }, []],
        ["keeps the rewards with an unknown DRep status", { dRepHex: DREP_HEX }, []],
      ])("%s, and does not change the vote", async (_name, voteDelegation, withdrawals) => {
        const transaction = await delegateToPool(voteDelegation);

        expect(transaction.getWithdrawals().map(w => w.amount)).toEqual(withdrawals);
        expect(transaction.getCertificates().map(c => c.type)).toEqual([
          TyphonTypes.CertificateType.STAKE_DELEGATION,
        ]);
      });
    });
  });

  describe("vote delegate transaction", () => {
    const KEY_DREP_ID = "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz";
    const SCRIPT_DREP_ID = "drep1yvqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq770f95";
    const ONES = "11".repeat(28);
    const ZEROS = "00".repeat(28);

    const voteTx = (voteTarget: VoteTarget | undefined): Transaction => ({
      family: "cardano",
      recipient: "",
      amount: new BigNumber(0),
      mode: "voteDelegate",
      poolId: undefined,
      protocolParams: getProtocolParamsFixture(),
      voteTarget,
    });

    const registered = {
      status: true,
      deposit: (2e6).toString(),
      dRepHex: undefined,
      rewards: new BigNumber(10e6),
    };

    const targets: Array<[string, VoteTarget, TyphonTypes.DRep]> = [
      [
        "key DRep",
        { type: "drep", dRepId: KEY_DREP_ID },
        { type: TyphonTypes.DRepType.ADDRESS, key: Buffer.from(ONES, "hex") },
      ],
      [
        "script DRep",
        { type: "drep", dRepId: SCRIPT_DREP_ID },
        { type: TyphonTypes.DRepType.SCRIPT, key: Buffer.from(ZEROS, "hex") },
      ],
      [
        "Always Abstain",
        ABSTAIN_VOTE_TARGET,
        { type: TyphonTypes.DRepType.ABSTAIN, key: undefined },
      ],
      [
        "Always No Confidence",
        NO_CONFIDENCE_VOTE_TARGET,
        { type: TyphonTypes.DRepType.NO_CONFIDENCE, key: undefined },
      ],
    ];

    const sum = (amounts: BigNumber[]) => amounts.reduce((a, b) => a.plus(b), new BigNumber(0));

    describe.each(targets)("to %s", (_name, voteTarget, expectedDRep) => {
      it("delegates the vote only, with no withdrawal, when the stake key is registered", async () => {
        const account = getCardanoAccountFixture({ delegation: registered });
        const transaction = await buildTransaction(account, voteTx(voteTarget));

        const certificates = transaction.getCertificates();
        expect(certificates).toHaveLength(1);
        expect(certificates[0].type).toBe(TyphonTypes.CertificateType.VOTE_DELEGATION);
        expect((certificates[0] as TyphonTypes.VoteDelegationCertificate).cert.dRep).toEqual(
          expectedDRep,
        );
        expect(transaction.getWithdrawals()).toEqual([]);
        expect(sum(transaction.getInputs().map(i => i.amount))).toEqual(
          sum(transaction.getOutputs().map(o => o.amount)).plus(transaction.getFee()),
        );
      });

      it("registers the stake key first and pays the deposit when it is not registered", async () => {
        const account = getCardanoAccountFixture({ delegation: undefined });
        const transaction = await buildTransaction(account, voteTx(voteTarget));
        const deposit = new BigNumber(getProtocolParamsFixture().stakeKeyDeposit);

        const certificates = transaction.getCertificates();
        expect(certificates.map(c => c.type)).toEqual([
          TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
          TyphonTypes.CertificateType.VOTE_DELEGATION,
        ]);
        expect(
          (certificates[0] as TyphonTypes.StakeKeyRegistrationCertificate).cert.deposit,
        ).toEqual(deposit);
        expect((certificates[1] as TyphonTypes.VoteDelegationCertificate).cert.dRep).toEqual(
          expectedDRep,
        );
        expect(transaction.getWithdrawals()).toEqual([]);
        expect(sum(transaction.getInputs().map(i => i.amount))).toEqual(
          sum(transaction.getOutputs().map(o => o.amount))
            .plus(transaction.getFee())
            .plus(deposit),
        );
      });
    });

    it("accepts a DRep ID in uppercase", async () => {
      const account = getCardanoAccountFixture({ delegation: registered });
      const transaction = await buildTransaction(
        account,
        voteTx({ type: "drep", dRepId: KEY_DREP_ID.toUpperCase() }),
      );
      const [certificate] =
        transaction.getCertificates() as TyphonTypes.VoteDelegationCertificate[];
      expect(certificate.cert.dRep.key).toEqual(Buffer.from(ONES, "hex"));
    });

    describe("input selection", () => {
      const ADDRESS =
        "00bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07db5e8ece0982acc4883de67c2e3411cc26bd56686a162074998c02bc";
      const tokens = (hashByte: string, count: number) =>
        Array.from({ length: count }, (_, i) => ({
          policyId: hashByte.repeat(56),
          assetName: i.toString(16).padStart(64, "0"),
          amount: new BigNumber(1),
        }));
      const utxo = (hashByte: string, amount: BigNumber, assetCount: number) => ({
        hash: hashByte.repeat(64),
        index: 0,
        address: ADDRESS,
        amount,
        tokens: tokens(hashByte, assetCount),
        paymentCredential: {
          key: "bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07", // gitleaks:allow
          path: { account: 0, chain: 0, coin: 1815, index: 0, purpose: 1852 },
        },
      });
      // A token UTXO above the 10 ADA buffer whose own token change leaves 1 ADA: not enough for
      // the 2 ADA deposit and the fee on its own.
      const heavyTokenUtxoAmount = TyphonUtils.calculateMinUtxoAmountBabbage(
        {
          address: TyphonUtils.getAddressFromHex(Buffer.from(ADDRESS, "hex")),
          amount: new BigNumber(45e15),
          tokens: tokens("a", 125),
        },
        new BigNumber(getProtocolParamsFixture().utxoCostPerByte),
      ).plus(1e6);

      it("uses a token UTXO above the 10 ADA buffer", () => {
        expect(heavyTokenUtxoAmount.gt(10e6)).toBe(true);
      });

      it("prefers a pure-ADA UTXO over a larger token-bearing one", async () => {
        const account = getCardanoAccountFixture({
          delegation: undefined,
          utxos: [utxo("a", heavyTokenUtxoAmount, 125), utxo("b", new BigNumber(4e6), 0)],
        });
        const transaction = await buildTransaction(account, voteTx(ABSTAIN_VOTE_TARGET));

        expect(transaction.getInputs().map(i => i.txId)).toEqual(["b".repeat(64)]);
      });

      it("adds inputs until the token change output is funded", async () => {
        const account = getCardanoAccountFixture({
          delegation: undefined,
          utxos: [utxo("a", heavyTokenUtxoAmount, 125), utxo("c", new BigNumber(4e6), 1)],
        });
        const transaction = await buildTransaction(account, voteTx(ABSTAIN_VOTE_TARGET));

        expect(transaction.getInputs().map(i => i.txId)).toEqual(["a".repeat(64), "c".repeat(64)]);
      });
    });

    describe("with little ADA", () => {
      const EXACT_FEE = 170_253;
      const [defaultUtxo] = getCardanoAccountFixture({}).cardanoResources.utxos;
      const buildWithUtxos = (amounts: number[], delegation?: Partial<CardanoDelegation>) =>
        buildTransaction(
          getCardanoAccountFixture({
            ...(delegation && { delegation }),
            utxos: amounts.map((amount, index) => ({
              ...defaultUtxo,
              index,
              amount: new BigNumber(amount),
            })),
          }),
          voteTx(ABSTAIN_VOTE_TARGET),
        );

      it.each([
        ["the fee would take all the ADA", [1e6], registered],
        ["the fee and the deposit would take all the ADA", [2.5e6], undefined],
      ])("refuses to build when %s", async (_name, amounts, delegation) => {
        await expect(buildWithUtxos(amounts, delegation)).rejects.toBeInstanceOf(
          CardanoNotEnoughFunds,
        );
      });

      it("builds without change when another UTXO stays unspent", async () => {
        const transaction = await buildWithUtxos([2e6 + EXACT_FEE, 1.5e6]);

        expect(transaction.getInputs()).toHaveLength(1);
        expect(transaction.getOutputs()).toHaveLength(0);
      });
    });

    it.each([
      ["no target", undefined],
      ["an invalid DRep ID", { type: "drep", dRepId: "drep1invalid" } as VoteTarget],
    ])("refuses to build with %s", async (_name, voteTarget) => {
      const account = getCardanoAccountFixture({ delegation: registered });
      await expect(buildTransaction(account, voteTx(voteTarget))).rejects.toThrow(
        CardanoInvalidDRepId,
      );
    });
  });

  describe("frozen account state — UTXO selection must not sort in place", () => {
    const deepFreeze = <T>(value: T): T => {
      if (value && typeof value === "object" && !Object.isFrozen(value)) {
        Object.freeze(value);
        Object.values(value).forEach(deepFreeze);
      }
      return value;
    };

    const makeTwoUtxos = () => [
      {
        hash: "e807160f59455ffc011e6d0a48c0922645797707b8520788f176ca21f2b49561",
        index: 0,
        address:
          "00bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07db5e8ece0982acc4883de67c2e3411cc26bd56686a162074998c02bc",
        amount: new BigNumber(20e6),
        tokens: [],
        paymentCredential: {
          key: "bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07", // gitleaks:allow
          path: { account: 0, chain: 0, coin: 1815, index: 0, purpose: 1852 },
        },
      },
      {
        hash: "f918271a6a566aad122f7e1b59d1a33756808818c9631899a287db32e3c5a672",
        index: 1,
        address:
          "00bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07db5e8ece0982acc4883de67c2e3411cc26bd56686a162074998c02bc",
        amount: new BigNumber(100e6),
        tokens: [],
        paymentCredential: {
          key: "bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07", // gitleaks:allow
          path: { account: 0, chain: 0, coin: 1815, index: 0, purpose: 1852 },
        },
      },
    ];

    it("builds a send transaction without mutating the frozen utxo array", async () => {
      const account = deepFreeze(
        getCardanoAccountFixture({ delegation: undefined, utxos: makeTwoUtxos() }),
      );
      await expect(buildTransaction(account, txPayload)).resolves.toBeDefined();
    });

    it("builds a send-all transaction without mutating the frozen utxo array", async () => {
      const account = deepFreeze(
        getCardanoAccountFixture({ delegation: undefined, utxos: makeTwoUtxos() }),
      );
      await expect(
        buildTransaction(account, { ...txPayload, useAllAmount: true }),
      ).resolves.toBeDefined();
    });

    it("builds a delegate transaction without mutating the frozen utxo array", async () => {
      const account = deepFreeze(
        getCardanoAccountFixture({
          delegation: { status: true, deposit: (2e6).toString(), rewards: new BigNumber(0) },
          utxos: makeTwoUtxos(),
        }),
      );
      await expect(
        buildTransaction(account, {
          ...txPayload,
          recipient: "",
          amount: new BigNumber(0),
          mode: "delegate",
          poolId: "7df262feae9201d1b2e32d4c825ca91b29fbafb2b8e556f6efb7f549",
        }),
      ).resolves.toBeDefined();
    });

    it("builds an undelegate transaction without mutating the frozen utxo array", async () => {
      const account = deepFreeze(
        getCardanoAccountFixture({
          delegation: { status: true, deposit: (2e6).toString(), rewards: new BigNumber(0) },
          utxos: makeTwoUtxos(),
        }),
      );
      await expect(
        buildTransaction(account, {
          ...txPayload,
          recipient: "",
          amount: new BigNumber(0),
          mode: "undelegate",
        }),
      ).resolves.toBeDefined();
    });

    it("builds a token-send transaction without mutating the frozen utxo/token arrays", async () => {
      const policyId = "a".repeat(56);
      const assetName = "74657374";
      const tokenId = `cardano/native/${policyId}${assetName}`;
      const tokenUtxos = makeTwoUtxos().map(u => ({
        ...u,
        tokens: [{ policyId, assetName, amount: new BigNumber(1000) }],
      }));

      const account = getCardanoAccountFixture({ delegation: undefined, utxos: tokenUtxos });
      account.cardanoResources.protocolParams = getProtocolParamsFixture();
      account.subAccounts = [
        {
          type: "TokenAccount",
          id: "token-account-1",
          token: { id: tokenId },
          balance: new BigNumber(1000),
        } as any,
      ];
      deepFreeze(account);

      await expect(
        buildTransaction(account, {
          ...txPayload,
          subAccountId: "token-account-1",
          amount: new BigNumber(500),
        }),
      ).resolves.toBeDefined();
    });
  });
});
