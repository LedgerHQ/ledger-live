import { useInitMemberKey } from "@features/platform-ledger-sync";
import { useKeyRingClient } from "./useKeyRingClient";

export function useInitMemberCredentials() {
  const { hasMemberKey, generateMemberKey } = useInitMemberKey(useKeyRingClient());
  return { hasMemberKey, generateMemberCredentials: generateMemberKey };
}
