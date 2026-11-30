import { TronAccountResourcesSchema, type TronAccountResources } from "./schema";

type TronAccountResourcesInput = {
  energy: string;
  energyLimit?: string;
  bandwidth: string;
  frozenBalance: string;
};

export function mockTronAccountResources(
  overrides?: Partial<TronAccountResourcesInput>,
): TronAccountResources {
  return TronAccountResourcesSchema.parse({
    energy: "5000",
    energyLimit: "10000",
    bandwidth: "1500",
    frozenBalance: "10000000",
    ...overrides,
  });
}
