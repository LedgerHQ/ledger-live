import "~/mocks/polyfills";
import { http, HttpResponse, delay, type RequestHandler } from "msw";
import { setupServer } from "msw/native";
import type { HttpMockRule } from "@ledgerhq/live-e2e-shared/bridge/types";
import { appNetworkLogStore } from "./appNetworkLogStore";

const HANDLER_FACTORIES = {
  GET: http.get,
  POST: http.post,
  PUT: http.put,
  PATCH: http.patch,
  DELETE: http.delete,
  ALL: http.all,
};

export function parseHttpMockRules(value: unknown): HttpMockRule[] {
  if (!Array.isArray(value)) throw new Error("httpMocks: expected an array of rules");
  value.forEach(rule => {
    if (typeof rule?.url !== "string") throw new Error("httpMocks: every rule needs a url");
    if (rule.method !== undefined && !(rule.method in HANDLER_FACTORIES)) {
      throw new Error(`httpMocks: unsupported method ${String(rule.method)}`);
    }
  });
  return value;
}

export function buildHttpMockHandlers(rules: HttpMockRule[]): RequestHandler[] {
  return rules.map(rule => {
    const createHandler = HANDLER_FACTORIES[rule.method ?? "ALL"];
    return createHandler(rule.url, async () => {
      if (rule.delayMs) await delay(rule.delayMs);
      if (rule.networkError) return HttpResponse.error();
      const status = rule.status ?? 200;
      return rule.json === undefined
        ? new HttpResponse(null, { status })
        : HttpResponse.json(rule.json, { status });
    });
  });
}

const server = setupServer();
server.events.on("request:match", ({ request }) => {
  appNetworkLogStore.recordMockAnswer(request.method, request.url);
});
server.events.on("unhandledException", ({ error }) => {
  appNetworkLogStore.recordMockError(String(error));
});
let listening = false;

/** `listen()` also swaps the global `WebSocket`, which would break the sockets the e2e bridge opens after boot. */
function listenWithoutWebSocketInterception(): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, "WebSocket");
  server.listen({ onUnhandledRequest: "bypass" });
  if (original) Object.defineProperty(globalThis, "WebSocket", original);
  else Reflect.deleteProperty(globalThis, "WebSocket");
}

/** Replaces every previously applied handler. Requests none matches reach the network untouched. */
export function applyHttpHandlers(handlers: RequestHandler[]): void {
  appNetworkLogStore.setMockingActive();
  if (!listening) {
    listenWithoutWebSocketInterception();
    listening = true;
  }
  server.resetHandlers();
  server.use(...handlers);
}

/** Replaces every previously applied rule. Requests no rule matches reach the network untouched. */
export function applyHttpMocks(rules: HttpMockRule[]): void {
  applyHttpHandlers(buildHttpMockHandlers(rules));
}
