export enum PreChecksStateType {
  LOADING = "LOADING",
  BATTERY_TOO_LOW = "BATTERY_TOO_LOW",
  DEVICE_LOCKED = "DEVICE_LOCKED",
  AWAITING_ALLOW_SECURE_CONNECTION = "AWAITING_ALLOW_SECURE_CONNECTION",
  ALLOW_SECURE_CONNECTION_REFUSED = "ALLOW_SECURE_CONNECTION_REFUSED",
  DEPRECATED_APPS_WARNING = "DEPRECATED_APPS_WARNING",
  DEVICE_DISCONNECTED = "DEVICE_DISCONNECTED",
  CONNECTION_TIMED_OUT = "CONNECTION_TIMED_OUT",
  UNEXPECTED_ERROR = "UNEXPECTED_ERROR",
}

export type PreChecksState =
  | {
      type: PreChecksStateType.LOADING;
    }
  | {
      type: PreChecksStateType.BATTERY_TOO_LOW;
      currentPercentage: number;
      cancel: () => void;
    }
  | {
      type: PreChecksStateType.DEVICE_LOCKED;
    }
  | {
      type: PreChecksStateType.AWAITING_ALLOW_SECURE_CONNECTION;
    }
  | {
      type: PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED;
      retry: () => void;
      cancel: () => void;
    }
  | {
      type: PreChecksStateType.DEPRECATED_APPS_WARNING;
      appNames: readonly string[];
      continue: () => void;
      cancel: () => void;
    }
  | {
      type: PreChecksStateType.DEVICE_DISCONNECTED;
    }
  | {
      type: PreChecksStateType.CONNECTION_TIMED_OUT;
      retry: () => void;
      cancel: () => void;
    }
  | {
      type: PreChecksStateType.UNEXPECTED_ERROR;
      error: unknown;
      cancel: () => void;
    };
