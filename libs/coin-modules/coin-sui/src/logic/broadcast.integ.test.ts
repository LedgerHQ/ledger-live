import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";
import { type SuiCoinConfig, suiDefaults } from "../config";
import { createConfigFetcher } from "../network/fetcher";
import { createSuiGrpcClient } from "../network/grpc/client";
import { withoutBuildSimulation } from "../network/sdk.grpc";
import { makeResolvedContext } from "../test/context";
import { fetchForeignOwnedSuiGasPayment } from "../test/testUtils";
import { broadcast } from "./broadcast";

const config: SuiCoinConfig = {
  ...suiDefaults.sui,
  status: { type: "active" },
  features: { transport: "grpc" },
  ledgerClientVersion: "lld/2.124.0-dev",
};
const context = makeResolvedContext(config);

describe("Broadcast", () => {
  it("throws when sender does not match gas object owner", async () => {
    // Without the build-time simulation, the ownership failure surfaces at broadcast.
    const client = withoutBuildSimulation(
      createSuiGrpcClient({ url: config.node.grpcUrl, fetcher: createConfigFetcher(config) }),
    );
    const keypair = Ed25519Keypair.generate();
    const sender = keypair.toSuiAddress();

    const gasPayment = await fetchForeignOwnedSuiGasPayment(client);

    const tx = new Transaction();
    tx.setSender(sender);
    tx.setGasPrice(191);
    tx.setGasBudget("2358000");
    tx.setGasPayment(gasPayment);
    const [coin] = tx.splitCoins(tx.gas, [1000n]);
    tx.transferObjects([coin], sender);

    const unsigned = await tx.build({ client });
    const { signature } = await keypair.signTransaction(unsigned);
    const unsignedB64 = Buffer.from(unsigned).toString("base64");

    await expect(
      broadcast(context, {
        transactionBlock: unsignedB64,
        signature,
      }),
    ).rejects.toThrow(/Transaction was not signed by the correct sender/);
  });
});
