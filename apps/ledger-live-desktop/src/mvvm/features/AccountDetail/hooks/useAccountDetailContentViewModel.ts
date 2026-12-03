import { useMemo } from "react";
import { resolveEmptyState, type AccountEmptyStateModel } from "@features/flow-account-detail-hero";
import {
  useAccountHeroPort,
  type AccountHeroPortResult,
} from "../components/Hero/useAccountHeroPort";
import type { AccountDetailTarget } from "../types";

export type AccountDetailContentViewModel = Readonly<{
  hero: AccountHeroPortResult;
  emptyState: AccountEmptyStateModel;
}>;

export function useAccountDetailContentViewModel(
  target: AccountDetailTarget,
): AccountDetailContentViewModel {
  const hero = useAccountHeroPort(target);
  const { hasActivity, availability } = hero.port;
  const emptyState = useMemo(
    () => resolveEmptyState({ hasActivity, availability }),
    [hasActivity, availability],
  );
  return { hero, emptyState };
}
