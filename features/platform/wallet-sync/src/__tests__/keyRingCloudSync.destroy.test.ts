import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { UpdateEvent } from "@shared/cloud-sync";
import type { KeyRingStream } from "@features/platform-key-ring";
import { createKeyRingCloudSync } from "../cloudSync/keyRingCloudSync";

const BASE = "http://cloudsync.destroy";
const deletions: string[] = [];
const server = setupServer(
  http.delete(`${BASE}/atomic/v1/:slug`, ({ request }) => {
    deletions.push(new URL(request.url).searchParams.get("id") ?? "");
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${BASE}/atomic/v1/:slug`, () => HttpResponse.json({ status: "no-data" })),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
  deletions.length = 0;
});

const stream: KeyRingStream = {
  ref: { treeId: KeyRingTreeIdSchema.parse("root-a"), streamPath: "m/0'/16'/0'" },
  withAuth: run => run({ accessToken: "token", permissions: {} } as never),
  encrypt: () => Promise.reject(new Error("not used")),
  decrypt: () => Promise.reject(new Error("not used")),
};

function setup(version: number | undefined = 3) {
  const saved: UpdateEvent<Record<string, unknown>>[] = [];
  const cloudSync = createKeyRingCloudSync<Record<string, unknown>>({
    apiBaseUrl: BASE,
    slug: "live",
    getCurrentVersion: () => version,
    saveNewUpdate: async event => {
      saved.push(event);
    },
  });
  return { cloudSync, saved };
}

describe("KeyRingCloudSync.destroy", () => {
  it("should delete the document on the server, then save the deletion", async () => {
    const { cloudSync, saved } = setup();

    await cloudSync.destroy(stream);

    expect(deletions).toEqual(["root-a"]);
    expect(saved).toEqual([{ type: "deleted-data" }]);
  });

  it("should save the deletion when the operation is still current", async () => {
    const { cloudSync, saved } = setup();
    const shouldSaveDeletion = jest.fn(() => true);

    await cloudSync.destroy(stream, { shouldSaveDeletion });

    expect(shouldSaveDeletion).toHaveBeenCalledTimes(1);
    expect(saved).toEqual([{ type: "deleted-data" }]);
  });

  it("should delete on the server but save nothing locally when the operation was superseded", async () => {
    const { cloudSync, saved } = setup();

    await cloudSync.destroy(stream, { shouldSaveDeletion: () => false });

    expect(deletions).toEqual(["root-a"]);
    expect(saved).toEqual([]);
  });

  it("should not guard the deletion a later pull saves", async () => {
    const { cloudSync, saved } = setup();
    await cloudSync.destroy(stream, { shouldSaveDeletion: () => false });

    await expect(cloudSync.pull(stream)).rejects.toBeInstanceOf(Error);

    expect(saved).toEqual([{ type: "deleted-data" }]);
  });

  it("should drop the guard after a failed deletion", async () => {
    const { cloudSync, saved } = setup();
    server.use(
      http.delete(`${BASE}/atomic/v1/:slug`, () => new HttpResponse(null, { status: 500 })),
    );

    await expect(
      cloudSync.destroy(stream, { shouldSaveDeletion: () => false }),
    ).rejects.toBeInstanceOf(Error);
    server.resetHandlers();
    await cloudSync.destroy(stream);

    expect(saved).toEqual([{ type: "deleted-data" }]);
  });

  it("should keep the guard of the deletion in flight when a second one is rejected", async () => {
    const { cloudSync, saved } = setup();
    const gate = { release: () => {} };
    const held = new Promise<void>(resolve => {
      gate.release = resolve;
    });
    server.use(
      http.delete(`${BASE}/atomic/v1/:slug`, async () => {
        await held;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const first = cloudSync.destroy(stream, { shouldSaveDeletion: () => false });
    await new Promise(resolve => setTimeout(resolve, 20));
    await expect(cloudSync.destroy(stream)).rejects.toBeInstanceOf(Error);
    gate.release();
    await first;

    expect(saved).toEqual([]);
  });

  it("should accept a new deletion once the one in flight ended, with its own guard", async () => {
    const { cloudSync, saved } = setup();
    await cloudSync.destroy(stream, { shouldSaveDeletion: () => false });

    await cloudSync.destroy(stream);

    expect(saved).toEqual([{ type: "deleted-data" }]);
  });
});
