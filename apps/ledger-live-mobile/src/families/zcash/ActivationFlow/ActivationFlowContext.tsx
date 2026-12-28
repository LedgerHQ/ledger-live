import React, { createContext, useContext, useMemo, useState } from "react";
import { localToday } from "./activation";

export type ActivationFlowState = {
  birthday: string;
  syncFromZero: boolean;
  ufvk: string;
  shieldedAddress: string | null;
  setBirthday: (value: string) => void;
  setSyncFromZero: (value: boolean) => void;
  setExportedKey: (ufvk: string, shieldedAddress: string | null) => void;
};

const ActivationFlowContext = createContext<ActivationFlowState | null>(null);

export function ActivationFlowProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [birthday, setBirthday] = useState(() => localToday());
  const [syncFromZero, setSyncFromZero] = useState(false);
  const [ufvk, setUfvk] = useState("");
  const [shieldedAddress, setShieldedAddress] = useState<string | null>(null);

  const value = useMemo<ActivationFlowState>(
    () => ({
      birthday,
      syncFromZero,
      ufvk,
      shieldedAddress,
      setBirthday,
      setSyncFromZero,
      setExportedKey: (key, address) => {
        setUfvk(key);
        setShieldedAddress(address);
      },
    }),
    [birthday, syncFromZero, ufvk, shieldedAddress],
  );

  return <ActivationFlowContext.Provider value={value}>{children}</ActivationFlowContext.Provider>;
}

export function useActivationFlow(): ActivationFlowState {
  const value = useContext(ActivationFlowContext);
  if (!value) throw new Error("useActivationFlow must be used inside ActivationFlowProvider");
  return value;
}
