import { WebSocketServer, WebSocket } from "ws";
import qrcode from "qrcode-terminal";
import { parseIdentity } from "@devtools/transport";
import { createSessionRegistry } from "./sessionRegistry.ts";
import { getLanIp as defaultGetLanIp } from "./ip.ts";
import { generateToken, isLoopback, validateToken } from "./token.ts";
import { isAllowedOrigin } from "./origin.ts";
import { createLogger } from "./log.ts";
import type { Logger, LanIpResolver } from "./types.ts";
import { msg } from "./messages.ts";
import { createToolManager } from "./toolManager.ts";

export type RelayHubOptions = {
  /** Bind address. Defaults to 0.0.0.0 (all interfaces, including Wi-Fi). */
  host?: string;
  /** Port. Defaults to 9090. */
  port?: number;
  /** Enable token-based auth for non-loopback connections. Defaults to true. Set to false only on trusted networks (e.g. USB localhost). */
  secure?: boolean;
  /** Web pages allowed to connect without the token, besides local ones and the deployed web-tools and its previews. Exact origins, such as `https://tools.example`. */
  allowedOrigins?: readonly string[];
  /** Stop the relay once no tool has been connected for this long. Hosts do not count, because apps always reconnect. Defaults to never. */
  idleTimeoutMs?: number;
  /** Log per-message events. Defaults to true. Set to false to reduce noise. */
  verbose?: boolean;
  /** Redirect all logs to a file instead of stdout. */
  logFile?: string;
  /** Injectable logger. Defaults to createLogger({ verbose, logFile }). */
  logger?: Logger;
  /** Injectable LAN IP resolver. Defaults to node:os networkInterfaces lookup. */
  getLanIp?: LanIpResolver;
};

/**
 * A pairing broker.
 *
 * Identity rides in the connect URL (no hello frame): a client dials
 * `ws://…/?role=tool&id=web-tools&target=<uid>`. This function is only the
 * socket shell — it accepts connections, forwards each message to its peer, and
 * logs. All pairing state lives in {@link createSessionRegistry}.
 */
export function createRelayHub(options: RelayHubOptions = {}) {
  const host = options.host ?? "0.0.0.0";
  const port = options.port ?? 9090;
  const token = (options.secure ?? true) ? generateToken() : null;
  const {
    log,
    warn,
    trace,
    write,
    close: closeLogger,
  } = options.logger ??
  createLogger({
    verbose: options.verbose,
    logFile: options.logFile,
  });
  const getLanIp = options.getLanIp ?? defaultGetLanIp;

  const registry = createSessionRegistry<WebSocket>();
  const ws = new WebSocketServer({ port, host });
  const toolManager = createToolManager();

  let isClosing = false;
  let idleTimer: NodeJS.Timeout | undefined;

  function restartIdleTimer() {
    clearTimeout(idleTimer);
    if (options.idleTimeoutMs === undefined || isClosing || toolManager.hasTools()) return;
    idleTimer = setTimeout(() => {
      log(msg.idle);
      close().catch((err: Error) => warn(msg.serverError(err.message)));
    }, options.idleTimeoutMs);
  }

  function close(): Promise<void> {
    isClosing = true;
    clearTimeout(idleTimer);
    return new Promise((resolve, reject) => {
      for (const client of ws.clients) client.terminate();
      ws.close(err => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  ws.once("listening", () => {
    restartIdleTimer();
    const address = ws.address();
    const actualPort = typeof address === "object" && address ? address.port : port;
    const lanIp = getLanIp();
    log(msg.listening(actualPort));
    if (lanIp) {
      const url = token
        ? `ws://${lanIp}:${actualPort}?token=${token}`
        : `ws://${lanIp}:${actualPort}`;
      log(msg.wifiUrl(url) + "\n");
      qrcode.generate(url, { small: true }, (s: string) => write(s));
    } else {
      warn(msg.noWifiIp);
    }
  });

  ws.on("connection", (socket, req) => {
    const remoteAddress = req.socket.remoteAddress;

    if (isLoopback(remoteAddress) && !isAllowedOrigin(req.headers.origin, options.allowedOrigins)) {
      warn(msg.originRejected(req.headers.origin));
      socket.terminate();
      return;
    }

    if (token && !isLoopback(remoteAddress)) {
      if (!validateToken(req.url, token)) {
        warn(msg.tokenRejected(remoteAddress));
        socket.terminate();
        return;
      }
    }

    const me = parseIdentity(req.url);
    if (!me) {
      warn(msg.invalidIdentity(req.url));
      socket.terminate();
      return;
    }

    const attached = registry.attach(me, socket);
    if (attached.status === "sessionless") {
      warn(msg.sessionless(me.id));
    } else {
      log(msg.attached(attached.role, me.id, attached.descriptor?.uid ?? "unknown"));
      if (attached.paired) log(msg.paired(attached.descriptor?.uid ?? "unknown"));
    }

    if (me.role === "tool") {
      toolManager.addTool(socket);
      restartIdleTimer();
      toolManager.sendDevicesTo(socket);
    } else if (me.role === "host" && attached.status === "filed") {
      const { uid } = attached.descriptor!;
      const name = [me.id, me.platform, me.version].filter(Boolean).join(" ");
      toolManager.addHost(uid, { id: uid, appId: me.id, name });
      toolManager.sendDevicesToAll();
    }

    const peerRole = me.role === "tool" ? "host" : "tool";
    socket.on("message", (data, isBinary) => {
      const peers = registry.peersOf(socket);
      const kind = isBinary ? "binary" : "text";
      if (peers) {
        for (const peer of peers)
          if (peer && peer.readyState === WebSocket.OPEN) {
            peer.send(data, { binary: isBinary });
            trace(msg.forwarded(me.id, peerRole, kind));
          } else {
            trace(msg.dropped(me.id, kind, peerRole));
          }
      } else {
        trace(msg.dropped(me.id, kind, peerRole));
      }
    });

    socket.on("close", () => {
      const entry = registry.detach(socket);
      if (entry?.role === "host") {
        if (entry.descriptor) {
          toolManager.removeHost(entry.descriptor.uid);
          toolManager.sendDevicesToAll();
        }
      } else {
        toolManager.removeTool(socket);
        restartIdleTimer();
      }

      if (entry) log(msg.disconnectedPeer(entry.role, me.id, entry.descriptor?.uid ?? "unknown"));
      else log(msg.disconnected(me.id));
      closeLogger();
    });

    socket.on("error", err => warn(msg.socketError(err.message)));
  });

  ws.on("error", err => warn(msg.serverError(err.message)));

  return { ws, close };
}
