import React, { useCallback, useEffect, useState } from "react";
import { WEB_TRANSPORT_DEVICE_IDS } from "../webTransports";
import { Actionable } from "./Actionable";

export function AppSetDeviceId({
  deviceId,
  setDeviceId,
}: {
  deviceId: string;
  setDeviceId: (deviceId: string) => void;
}) {
  const [localDeviceId, setLocalDeviceId] = useState(deviceId);
  useEffect(() => {
    setLocalDeviceId(deviceId);
  }, [deviceId]);

  const action = useCallback(
    (deviceId: string) => (setDeviceId(deviceId), deviceId),
    [setDeviceId],
  );

  return (
    <Actionable
      buttonTitle="Set DeviceId"
      inputs={deviceId !== localDeviceId ? [localDeviceId] : null}
      action={action}
      value={deviceId}
      setValue={v => setDeviceId(v || deviceId)}
      valueDisplay={v => v}
    >
      <select
        className="flex-1 bg-base border border-base rounded-md px-8 py-6 body-2 text-base"
        value={localDeviceId}
        onChange={e => setLocalDeviceId(e.target.value)}
      >
        {WEB_TRANSPORT_DEVICE_IDS.map(id => (
          <option key={id} value={id}>
            {id}
          </option>
        ))}
      </select>
    </Actionable>
  );
}
