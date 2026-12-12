import { selectHasKeyRingMemberKey, selectIsKeyRingMember } from "@domain/entity-key-ring";
import { useFeature } from "@features/platform-feature-flags";
import { selectKeyRingSession } from "@features/platform-key-ring";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { useSelector } from "LLD/hooks/redux";
import { useKeyRingClient } from "./useKeyRingClient";
import { QueryKey } from "./type.hooks";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { useLifeCycle } from "./walletSync.hooks";

export function useGetMembers() {
  const sdk = useKeyRingClient();
  const session = useSelector(selectKeyRingSession);
  const isMember = useSelector(selectIsKeyRingMember);
  const hasMemberKey = useSelector(selectHasKeyRingMemberKey);
  const { handleError } = useLifeCycle();
  const featureWalletSync = useFeature("lldWalletSync");
  const { trustchainApiBaseUrl } = getWalletSyncEnvironmentParams(
    featureWalletSync?.params?.environment,
  );
  // Changes with each key rotation, so the members list is fetched again after one.
  const treeStreamRef = useMemo(() => sdk.getStream(session)?.ref ?? null, [sdk, session]);

  function fetchMembers() {
    if (!hasMemberKey) {
      return;
    }

    return sdk.listMembers(session);
  }

  const {
    isLoading: isMembersLoading,
    data: instances,
    isError: isErrorGetMembers,
    error: getMembersError,
  } = useQuery({
    // The backend is part of the key: a flag environment change rebuilds the client.
    queryKey: [QueryKey.getMembers, trustchainApiBaseUrl, treeStreamRef],
    queryFn: () => fetchMembers(),
    refetchOnMount: true,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    retry: false,
    enabled: isMember && hasMemberKey,
  });

  useEffect(() => {
    if (isErrorGetMembers) {
      handleError(getMembersError);
    }
  }, [handleError, getMembersError, isErrorGetMembers]);

  return {
    isMembersLoading: isMembersLoading,
    instances,
    isError: isErrorGetMembers,
    error: getMembersError,
  };
}
