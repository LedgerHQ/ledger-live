import React, { useState } from "react";
import { getEnv } from "@shared/env";
import { Switch } from "@ledgerhq/lumen-ui-react";
import { Track } from "@shared/analytics-react";
import { setMockServerTransportEnabled } from "~/renderer/mockServerTransport";

const EnableMockServerTransportToggle = () => {
  const [enabled, setEnabled] = useState<boolean>(() => getEnv("MOCK_SERVER_TRANSPORT"));

  const handleChangeSwitch = (checked: boolean) => {
    setEnabled(checked);
    setMockServerTransportEnabled(checked);
  };

  return (
    <>
      <Track onUpdate event="EnableMockServerTransport" />
      <Switch
        selected={enabled}
        onChange={handleChangeSwitch}
        data-testid="settings-enable-mock-server-transport"
      />
    </>
  );
};

export default EnableMockServerTransportToggle;
