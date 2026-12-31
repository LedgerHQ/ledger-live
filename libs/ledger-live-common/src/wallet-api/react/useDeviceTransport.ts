import { useCallback, useEffect, useMemo, useRef } from "react";
import type { WalletHandlers } from "@ledgerhq/wallet-api-server";
import { first } from "rxjs/operators";
import type { Subject } from "rxjs";
import openTransportAsSubject, { type BidirectionalEvent } from "../../hw/openTransportAsSubject";
import type { DeviceTransport } from "../handlers/types";

export function useDeviceTransport(acquire?: () => () => void): DeviceTransport {
  const transportRef = useRef<Subject<BidirectionalEvent> | undefined>(undefined);

  const subscribe = useCallback(
    (deviceId: string) => {
      if (transportRef.current) throw new Error("Device already opened");
      const release = acquire?.();
      const clear = () => {
        transportRef.current = undefined;
        release?.();
      };
      try {
        transportRef.current = openTransportAsSubject({ deviceId });
        transportRef.current.subscribe({ complete: clear, error: clear });
      } catch (error) {
        clear();
        throw error;
      }
    },
    [acquire],
  );

  const close = useCallback(() => {
    transportRef.current?.complete();
  }, []);

  const exchange = useCallback<WalletHandlers["device.exchange"]>(({ apduHex }) => {
    const subject$ = transportRef.current;

    return new Promise((resolve, reject) => {
      if (!subject$) {
        reject(new Error("No device transport"));
        return;
      }

      subject$.pipe(first(e => e.type === "device-response" || e.type === "error")).subscribe({
        next: e => {
          if (e.type === "device-response") {
            resolve(e.data);
            return;
          }
          if (e.type === "error") {
            reject(e.error || new Error("deviceExchange: unknown error"));
          }
        },
        error: reject,
      });

      subject$.next({ type: "input-frame", apduHex });
    });
  }, []);

  useEffect(() => () => close(), [close]);

  return useMemo(
    () => ({ ref: transportRef, subscribe, close, exchange }),
    [close, exchange, subscribe],
  );
}
