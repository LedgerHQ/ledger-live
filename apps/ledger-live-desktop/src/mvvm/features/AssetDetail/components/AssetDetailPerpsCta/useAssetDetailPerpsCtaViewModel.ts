import { useCallback } from "react";
import { useNavigate } from "react-router";

export function useAssetDetailPerpsCtaViewModel() {
  const navigate = useNavigate();

  const onOpenPerps = useCallback(
    function onOpenPerps() {
      navigate("/perps");
    },
    [navigate],
  );

  return { onOpenPerps };
}
