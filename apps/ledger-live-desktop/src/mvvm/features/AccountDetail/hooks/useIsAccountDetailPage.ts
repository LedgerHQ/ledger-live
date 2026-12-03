import { useAccountDetailFeature } from "@features/flow-account-detail";
import { useAccountTargetFromPathname } from "./useAccountDetailTarget";

export function useIsAccountDetailPage(pathname: string): boolean {
  return useAccountDetailFeature(useAccountTargetFromPathname(pathname)?.currency.id);
}
