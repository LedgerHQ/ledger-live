import React from "react";
import { Navigate, useNavigate } from "react-router";
import { useFeature } from "@features/platform-feature-flags";
import { MockAccountsTool } from "@features/flow-settings-debug";
import { DebugToolPage } from "@features/flow-settings-debug/web";
import { useMockAccountsToolAdapter } from "./useMockAccountsToolAdapter";

export function MockAccountsToolScreen() {
  return <MockAccountsTool port={useMockAccountsToolAdapter()} />;
}

export function LegacyMockAccountsToolRoute() {
  const navigate = useNavigate();
  const newSettings = useFeature("newSettings");

  if (newSettings?.enabled) return <Navigate to="/settings/debug/mockAccounts" replace />;

  return (
    <DebugToolPage tool="mockAccounts" navigation={{ open: () => navigate("/settings/developer") }}>
      <MockAccountsToolScreen />
    </DebugToolPage>
  );
}
