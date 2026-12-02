import React, { useCallback } from "react";
import { useNavigate } from "react-router";
import { toDebugPath } from "@features/flow-settings-debug";
import { MockAccountsTool } from "@features/flow-settings-debug/web";
import { useMockAccountsToolAdapter } from "./useMockAccountsToolAdapter";

const GENERATORS_PATH = `/settings/${toDebugPath({ kind: "menu", section: "generators" })}`;

/** The mock accounts tool of the Debug section's Mock accounts, on its own Developer page. */
export function MockAccountsToolScreen() {
  const navigate = useNavigate();
  const port = useMockAccountsToolAdapter();
  const goBack = useCallback(() => navigate(GENERATORS_PATH), [navigate]);

  return (
    <div className="p-24">
      <MockAccountsTool port={port} onBack={goBack} />
    </div>
  );
}
