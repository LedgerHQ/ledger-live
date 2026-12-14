import { makeResolvedContext, makeSuiConfig } from "../test/context";
import { getAllBalancesCached } from "./sdk";
import { getAllBalancesCachedGraphQL, withGraphQLApi } from "./sdk.graphql";
import { getAllBalancesGrpc, withGrpcApi } from "./sdk.grpc";

jest.mock("./sdk.graphql", () => ({
  ...jest.requireActual("./sdk.graphql"),
  withGraphQLApi: jest.fn((_context, execute) => execute({})),
  getAllBalancesCachedGraphQL: jest.fn(),
}));
jest.mock("./sdk.grpc", () => ({
  ...jest.requireActual("./sdk.grpc"),
  withGrpcApi: jest.fn((_context, execute) => execute({})),
  getAllBalancesGrpc: jest.fn(),
}));

const OWNER = `0x${"a".repeat(64)}`;
const balance = (totalBalance: string) => [
  { coinType: "0x2::sui::SUI", totalBalance, fundsInAddressBalance: "0" },
];

const contextFor = (
  overrides: { grpcUrl?: string; graphqlUrl?: string; transport?: "grpc" | "graphql" } = {},
  cacheTtlMs?: number,
) =>
  makeResolvedContext(
    makeSuiConfig({
      node: {
        graphqlUrl: overrides.graphqlUrl ?? "https://g.example/graphql",
        grpcUrl: overrides.grpcUrl ?? "https://r.example",
        ...(cacheTtlMs !== undefined && { cacheTtlMs }),
      },
      features: { transport: overrides.transport ?? "grpc" },
    }),
  );

describe("getAllBalancesCached", () => {
  const grpc = getAllBalancesGrpc as jest.Mock;
  const graphql = getAllBalancesCachedGraphQL as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    getAllBalancesCached.reset();
    grpc.mockResolvedValue(balance("1"));
    graphql.mockResolvedValue(balance("2"));
  });

  it("serves a repeated read from the cache", async () => {
    const context = contextFor();

    await getAllBalancesCached(context, OWNER);
    await getAllBalancesCached(context, OWNER);

    expect(grpc).toHaveBeenCalledTimes(1);
    expect(withGrpcApi).toHaveBeenCalledTimes(1);
  });

  it("reads past the cache with `force`", async () => {
    const context = contextFor();

    await getAllBalancesCached(context, OWNER);
    await getAllBalancesCached.force(context, OWNER);

    expect(grpc).toHaveBeenCalledTimes(2);
  });

  it("keeps an entry per node, even when the nodes share a network", async () => {
    grpc.mockResolvedValueOnce(balance("10")).mockResolvedValueOnce(balance("20"));

    const first = await getAllBalancesCached(contextFor({ grpcUrl: "https://a.example" }), OWNER);
    const second = await getAllBalancesCached(contextFor({ grpcUrl: "https://b.example" }), OWNER);

    expect(first[0]?.totalBalance).toBe("10");
    expect(second[0]?.totalBalance).toBe("20");
    expect(grpc).toHaveBeenCalledTimes(2);
  });

  it("keys a GraphQL read by the GraphQL endpoint, not the gRPC one", async () => {
    await getAllBalancesCached(
      contextFor({ transport: "graphql", graphqlUrl: "https://a.example/graphql" }),
      OWNER,
    );
    await getAllBalancesCached(
      contextFor({ transport: "graphql", graphqlUrl: "https://b.example/graphql" }),
      OWNER,
    );

    expect(graphql).toHaveBeenCalledTimes(2);
    expect(withGraphQLApi).toHaveBeenCalledTimes(2);
  });

  it("keeps an entry per transport", async () => {
    await getAllBalancesCached(contextFor({ transport: "grpc" }), OWNER);
    await getAllBalancesCached(contextFor({ transport: "graphql" }), OWNER);

    expect(grpc).toHaveBeenCalledTimes(1);
    expect(graphql).toHaveBeenCalledTimes(1);
  });

  it("rebuilds the cache when node.cacheTtlMs changes", async () => {
    await getAllBalancesCached(contextFor({}, 60_000), OWNER);
    await getAllBalancesCached(contextFor({}, 60_000), OWNER);
    expect(grpc).toHaveBeenCalledTimes(1);

    await getAllBalancesCached(contextFor({}, 5_000), OWNER);
    expect(grpc).toHaveBeenCalledTimes(2);
  });

  it("keeps the entries of currencies that use different TTLs", async () => {
    const mainnet = contextFor({ grpcUrl: "https://a.example" }, 60_000);
    const testnet = contextFor({ grpcUrl: "https://b.example" }, 5_000);

    await getAllBalancesCached(mainnet, OWNER);
    await getAllBalancesCached(testnet, OWNER);
    await getAllBalancesCached(mainnet, OWNER);
    await getAllBalancesCached(testnet, OWNER);

    expect(grpc).toHaveBeenCalledTimes(2);
  });

  it("keeps at most four TTL caches, dropping the oldest", async () => {
    for (const ttl of [1_000, 2_000, 3_000, 4_000, 5_000]) {
      await getAllBalancesCached(contextFor({}, ttl), OWNER);
    }
    expect(grpc).toHaveBeenCalledTimes(5);

    await getAllBalancesCached(contextFor({}, 5_000), OWNER);
    await getAllBalancesCached(contextFor({}, 2_000), OWNER);
    expect(grpc).toHaveBeenCalledTimes(5);

    await getAllBalancesCached(contextFor({}, 1_000), OWNER);
    expect(grpc).toHaveBeenCalledTimes(6);
  });

  it("rejects instead of throwing when the TTL is invalid", async () => {
    await expect(getAllBalancesCached(contextFor({}, 0), OWNER)).rejects.toThrow("node.cacheTtlMs");
  });

  it("expires an entry after node.cacheTtlMs", async () => {
    const context = contextFor({}, 30);

    await getAllBalancesCached(context, OWNER);
    await getAllBalancesCached(context, OWNER);
    expect(grpc).toHaveBeenCalledTimes(1);

    await new Promise(resolve => setTimeout(resolve, 60));
    await getAllBalancesCached(context, OWNER);
    expect(grpc).toHaveBeenCalledTimes(2);
  });
});
