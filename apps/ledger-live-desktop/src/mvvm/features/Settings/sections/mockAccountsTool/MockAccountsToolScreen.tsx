import React from "react";
import { Navigate, useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { MockAccountsTool } from "@features/flow-settings-debug/web";
import { useMockAccountsToolAdapter } from "./useMockAccountsToolAdapter";

export function MockAccountsToolScreen({ onBack }: Readonly<{ onBack?: () => void }>) {
  return <MockAccountsTool port={useMockAccountsToolAdapter()} onBack={onBack} />;
}

export function LegacyMockAccountsToolRoute() {
  const navigate = useNavigate();
  const newSettings = useFeature("newSettings");

  if (newSettings?.enabled) return <Navigate to="/settings/debug/mockAccounts" replace />;

  return (
    <div className="p-24">
      <MockAccountsToolScreen onBack={() => navigate("/settings/developer")} />
    </div>
  );
}
