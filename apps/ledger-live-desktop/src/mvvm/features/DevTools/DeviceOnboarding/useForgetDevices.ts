import { useCallback } from "react";
import { useDispatch } from "LLD/hooks/redux";
import { forgetDebugDevices } from "~/renderer/actions/debugSettings";

export function useForgetDevices(): () => void {
  const dispatch = useDispatch();
  return useCallback(() => {
    dispatch(forgetDebugDevices());
  }, [dispatch]);
}
