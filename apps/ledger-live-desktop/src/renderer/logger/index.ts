import * as datadog from "~/datadog/renderer";

export type LogEntry = {
  level: string;
  message?: string;
  timestamp?: string;
  type?: string;
  [key: string]: unknown;
};

export interface LogTransport {
  log(entry: LogEntry, callback: () => void): void;
}

// Kept in memory for later use on Ctrl+E.
class MemoryTransport implements LogTransport {
  _logs: LogEntry[] = [];
  capacity = 3000;
  private readonly listeners = new Set<(entry: LogEntry) => void>();

  getMemoryLogs() {
    return this._logs.slice(0).reverse();
  }

  subscribe(listener: (entry: LogEntry) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  log(info: LogEntry, callback: () => void) {
    this._logs.push(info);
    const l = this._logs.length;
    if (l > this.capacity) this._logs.splice(0, l - this.capacity);
    for (const listener of this.listeners) listener(info);
    callback();
  }
}

export const memoryLogger = new MemoryTransport();
const transports: LogTransport[] = [memoryLogger];

export const add = (transport: LogTransport) => {
  transports.push(transport);
};

const noop = () => {};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function emit(entry: LogEntry) {
  const withTimestamp: LogEntry = { timestamp: new Date().toISOString(), ...entry };
  for (const transport of transports) {
    try {
      transport.log(withTimestamp, noop);
    } catch {
      // A failing transport must never break the caller.
    }
  }
}

const logger = {
  log(levelOrEntry: string | LogEntry, message?: unknown, ...meta: unknown[]) {
    if (typeof levelOrEntry !== "string") {
      emit(levelOrEntry);
      return;
    }

    // `type` must stay top-level for the VERBOSE filter.
    if (meta.length === 0 && isPlainObject(message)) {
      emit({
        ...message,
        ...(message instanceof Error && { message: message.message, stack: message.stack }),
        level: levelOrEntry,
      } as LogEntry);
      return;
    }

    const error = meta.find((value): value is Error => value instanceof Error);
    const nonErrorMeta = meta.filter(value => value !== error);
    const [first, ...rest] = nonErrorMeta;
    const hasMeta = isPlainObject(first);
    const extra = hasMeta ? rest : nonErrorMeta;
    const text = typeof message === "string" ? message : JSON.stringify(message);
    emit({
      level: levelOrEntry,
      message: error ? `${text} ${error.message}` : text,
      ...(hasMeta ? first : {}),
      ...(error && { stack: error.stack }),
      ...(extra.length ? { extra } : {}),
    });
  },
};

export function enableDebugLogger(filter?: (log: LogEntry) => boolean) {
  add({
    log(log: LogEntry, callback: () => void) {
      if (filter && !filter(log)) {
        callback();
        return;
      }
      /* eslint-disable no-console */
      switch (log.level) {
        case "error":
          console.error(JSON.stringify(log));
          break;
        case "warn":
          console.warn(JSON.stringify(log));
          break;
        default:
          console.log(JSON.stringify(log));
          break;
      }
      /* eslint-enable */
      callback();
    },
  });
}
const logDb = !process.env.NO_DEBUG_DB;
const logRedux = !process.env.NO_DEBUG_ACTION;
const logTabkey = !process.env.NO_DEBUG_TAB_KEY;
const logWS = !process.env.NO_DEBUG_WS;
const logNetwork = !process.env.NO_DEBUG_NETWORK;
const logAnalytics = !process.env.NO_DEBUG_ANALYTICS;
const logApdu = !process.env.NO_DEBUG_DEVICE;
const logCountervalues = !process.env.NO_DEBUG_COUNTERVALUES;
const ANALYTICS_TYPE = "analytics";

type RTKQueryMeta = {
  arg?: unknown;
  endpointName?: string;
  requestId?: string;
  requestStatus?: string;
};

function isRTKQueryMeta(meta: unknown): meta is RTKQueryMeta {
  return (
    typeof meta === "object" &&
    meta !== null &&
    ("arg" in meta || "endpointName" in meta || "requestId" in meta)
  );
}

export default {
  onDB: (way: "read" | "write" | "clear", name: string) => {
    const msg = `📁  ${way} ${name}`;
    if (logDb) {
      logger.log("debug", msg, {
        type: "db",
      });
    }
  },
  // tracks Redux actions (NB not all actions are serializable)

  onReduxAction: (action: { type: string; meta?: unknown; error?: unknown; payload?: unknown }) => {
    if (logRedux) {
      const logData: Record<string, unknown> = {
        type: "action",
      };

      // Extract RTK Query details for better logging
      if (action.type.includes("/executeQuery/") || action.type.includes("/executeMutation/")) {
        if (isRTKQueryMeta(action.meta)) {
          if (action.meta.arg) {
            logData.queryArg = action.meta.arg;
          }
          if (action.meta.endpointName) {
            logData.endpointName = action.meta.endpointName;
          }
          if (action.meta.requestId) {
            logData.requestId = action.meta.requestId;
          }
        }

        // For rejected actions, include error details
        if (action.type.includes("/rejected")) {
          if (action.error) {
            logData.error = action.error;
          }
          if (action.payload) {
            logData.payload = action.payload;
          }
        }
      }

      logger.log("debug", `⚛️  ${action.type}`, logData);
    }
  },
  // tracks keyboard events
  onTabKey: (activeElement?: HTMLElement | null) => {
    if (!activeElement) return;
    const { classList, tagName } = activeElement;
    const displayEl = `${tagName.toLowerCase()}${classList.length ? ` ${classList.item(0)}` : ""}`;
    const msg = `⇓ <TAB> - active element ${displayEl}`;
    if (logTabkey) {
      logger.log("debug", msg, {
        type: "keydown",
      });
    }
  },
  apdu: (log: string) => {
    if (logApdu) {
      logger.log("debug", log, {
        type: "apdu",
      });
    }
  },
  websocket: (type: string, obj?: object) => {
    if (logWS) {
      logger.log("debug", `~ ${type}`, {
        ...obj,
        type: "ws",
      });
    }
  },
  network: ({ method, url, data }: { method: string; url: string; data: unknown }) => {
    const log = `➡📡  ${method} ${url}`;
    if (logNetwork) {
      logger.log("info", log, {
        type: "network",
        data,
      });
    }
  },
  networkSucceed: ({
    method,
    url,
    status,
    responseTime,
  }: {
    method: string;
    url: string;
    status: number;
    responseTime: number;
  }) => {
    const log = `✔📡  HTTP ${status} ${method} ${url} – finished in ${responseTime.toFixed(0)}ms`;
    if (logNetwork) {
      logger.log("info", log, {
        type: "network-response",
      });
    }
  },
  networkError: ({
    method,
    url,
    status,
    error,
    responseTime,
    ...rest
  }: {
    method: string;
    url: string;
    status: number;
    error: string;
    responseTime: number;
  }) => {
    const log = `✖📡  HTTP ${status} ${method} ${url} – ${error} – failed after ${responseTime.toFixed(
      0,
    )}ms`;
    if (logNetwork) {
      logger.log("info", log, {
        type: "network-error",
        status,
        method,
        ...rest,
      });
    }
  },
  networkDown: ({
    method,
    url,
    responseTime,
  }: {
    method: string;
    url: string;
    responseTime: number;
  }) => {
    const log = `✖📡  NETWORK DOWN – ${method} ${url} – after ${responseTime.toFixed(0)}ms`;
    if (logNetwork) {
      logger.log("info", log, {
        type: "network-down",
      });
    }
  },
  analyticsStart: (id: string, props: object) => {
    if (logAnalytics) {
      logger.log("info", `△ start() with user id ${id}`, {
        type: ANALYTICS_TYPE,
        data: props,
      });
    }
  },
  analyticsTrack: (event: string, properties?: object) => {
    if (logAnalytics) {
      logger.log("info", `△ track ${event}`, {
        type: ANALYTICS_TYPE,
        data: properties,
      });
    }
    datadog.addBreadcrumb({
      level: "info",
      category: "track",
      message: event,
      data: properties as Record<string, unknown>,
    });
  },
  analyticsPage: (message: string, properties?: object | null) => {
    if (logAnalytics) {
      logger.log("info", `△ ${message}`, {
        type: ANALYTICS_TYPE,
        data: properties,
      });
    }
    datadog.addBreadcrumb({
      level: "info",
      category: "page",
      message,
      data: (properties ?? undefined) as Record<string, unknown> | undefined,
    });
  },
  countervalues: (...args: unknown[]) => {
    if (logCountervalues) {
      logger.log("debug", "Countervalues:", ...args);
    }
  },
  // General functions in case the hooks don't apply

  debug: (...args: unknown[]) => {
    logger.log("debug", ...args);
  },
  info: (...args: unknown[]) => {
    logger.log("info", ...args);
  },
  log: (...args: unknown[]) => {
    logger.log("info", ...args);
  },
  warn: (...args: unknown[]) => {
    logger.log("warn", ...args);
  },
  error: (...args: unknown[]) => {
    logger.log("error", ...args);
  },
  critical: (error: unknown, context?: string) => {
    if (context) {
      datadog.addBreadcrumb({
        level: "error",
        category: "context",
        message: context,
      });
    }
    const err = error instanceof Error ? error : new Error(String(error));
    logger.log("error", err.message, {
      stack: err.stack,
      ...err,
    });
    // anything else has no type and no stack of its own: in Datadog it becomes an unsearchable
    // "null" / "[object Object]" issue merged with every other caller, so we keep it local
    if (error instanceof Error || typeof error === "string") {
      datadog.captureException(err);
    }
  },
  add,
  onLog: (log: LogEntry | string) => {
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    logger.log(log as LogEntry);
  },
};
