import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { Transaction } from "@mysten/sui/transactions";
import { suiDefaults } from "../config";
import { createConfigFetcher } from "../network/fetcher";
import { createSuiGrpcClient } from "../network/grpc/client";
import { withoutBuildSimulation } from "../network/sdk.grpc";
import { fetchForeignOwnedSuiGasPayment } from "../test/testUtils";
import { makeSuiConfig, makeSuiContext } from "../test/context";
import { makeBroadcast } from "./broadcast";

const config = makeSuiConfig({
  ...suiDefaults.sui,
  status: { type: "active" },
  features: { transport: "grpc" },
  ledgerClientVersion: "lld/2.124.0-dev",
});
const broadcast = makeBroadcast(makeSuiContext(config));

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
      broadcast({
        account: {
          currency: { id: "sui" },
        },
        signedOperation: {
          operation: {
            id: "integ-out",
            type: "OUT",
          },
          signature,
          rawData: { unsigned: unsignedB64, serializedSignature: signature },
        },
      } as any),
    ).rejects.toThrow(/Transaction was not signed by the correct sender/);
  });
});
