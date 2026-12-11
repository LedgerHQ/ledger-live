import { runInThisContext } from "node:vm";

// jsdom has no fetch, and its AbortSignal is not the one a Node Request accepts: lend both, and
// what MSW and RTK Query read with them, from Node, before any test file loads.
const node = runInThisContext("globalThis") as typeof globalThis;

Object.assign(globalThis, {
  fetch: node.fetch,
  AbortController: node.AbortController,
  AbortSignal: node.AbortSignal,
  Headers: node.Headers,
  Request: node.Request,
  Response: node.Response,
  ReadableStream: node.ReadableStream,
  WritableStream: node.WritableStream,
  TransformStream: node.TransformStream,
  BroadcastChannel: node.BroadcastChannel,
  TextEncoder: node.TextEncoder,
  TextDecoder: node.TextDecoder,
});
