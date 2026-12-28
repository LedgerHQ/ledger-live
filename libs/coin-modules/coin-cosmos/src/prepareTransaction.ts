import { getEnv } from "@ledgerhq/live-env";
import { log } from "@ledgerhq/logs";
import BigNumber from "bignumber.js";
import { buildTransaction, CosmosTransactionParams, txToMessages } from "./buildTransaction";
import cryptoFactory from "./chain/chain";
import type { CosmosCoinConfig } from "./config";
import { CosmosAPI } from "./network/Cosmos";

export const getEstimatedFees = async (
  config: CosmosCoinConfig,
  params: CosmosTransactionParams,
): Promise<{
  gasWanted: BigNumber;
  gasWantedFees: BigNumber;
}> => {
  const chainInstance = cryptoFactory(params.currencyId, config);
  let gasUsed = new BigNumber(chainInstance.defaultGas);

  const cosmosAPI = new CosmosAPI(params.currencyId, undefined, config);
  const { protoMsgs } = txToMessages(params, chainInstance);
  const { sequence, pubKey, pubKeyType } = await cosmosAPI.getAccount(params.senderAddress);

  const unsignedTx = buildTransaction({
    protoMsgs,
    gasLimit: undefined,
    feeAmount: [
      {
        denom: params.denom,
        amount: "1", // Amount should just not be 0 as it would impact the simulation by requiring less gas
      },
    ],
    memo: params.memo,
    pubKey,
    pubKeyType,
    sequence,
    // Signature isn't verified during simulation, but size matters (:wink::wink:)
    // and content not being 0 as well as it would require less gas
    signature: Uint8Array.from(Buffer.alloc(65).fill(1)),
  });

  try {
    gasUsed = await cosmosAPI.simulate(Array.from(unsignedTx));
  } catch (e) {
    log("debug", "failed to estimate gas usage during tx simulation", {
      e,
    });
  }

  const gasWanted = gasUsed
    .times(getEnv("COSMOS_GAS_AMPLIFIER"))
    .integerValue(BigNumber.ROUND_CEIL);

  const gasWantedFees = gasWanted
    .times(chainInstance.minGasPrice)
    .integerValue(BigNumber.ROUND_CEIL);

  return { gasWanted, gasWantedFees };
};
