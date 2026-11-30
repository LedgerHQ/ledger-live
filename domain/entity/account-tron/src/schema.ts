import { z } from "zod";
import { AccountUUIDSchema } from "@domain/entity-account";
import { AmountStrSchema } from "@domain/entity-account-balance";

/** Tron-specific account resources shown on Account Detail (bandwidth, energy, frozen TRX). */
export const TronAccountResourcesSchema = z.object({
  energy: AmountStrSchema,
  energyLimit: AmountStrSchema.optional(),
  bandwidth: AmountStrSchema,
  frozenBalance: AmountStrSchema,
});

export const AccountTronStateSchema = z.partialRecord(
  AccountUUIDSchema,
  TronAccountResourcesSchema,
);

export type TronAccountResources = z.infer<typeof TronAccountResourcesSchema>;
export type AccountTronState = z.infer<typeof AccountTronStateSchema>;

export const initialAccountTronState: AccountTronState = {};

declare module "@domain/entity-account-data" {
  interface AccountDataRegistry {
    /** Family-specific kind for Tron account resources (bandwidth, energy, frozen balance). */
    tronResources: { query: undefined; result: TronAccountResources };
  }
}
