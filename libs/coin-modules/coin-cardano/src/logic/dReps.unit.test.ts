import network from "@ledgerhq/live-network";
import type { APIDRep, APIGetDRepList } from "../api/api-types";
import { cardanoCoinConfig as config } from "../fixtures/config";
import type { CardanoDelegation } from "../types";
import { CardanoDRepListError } from "../errors";
import { getDRep, listDReps, withDRepStatus } from "./dReps";
import BigNumber from "bignumber.js";

jest.mock("@ledgerhq/live-network");

const ACTIVE = {
  hex: "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab",
  dRepId: "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx",
};
const RETIRED = {
  hex: "220096a5deb8395e0d26469c2082f8aa8a026935f1e72c8652f22da3d9",
  dRepId: "drep1ygqfdfw7hqu4urfxg6wzpqhc429qy6f478njepjj7gk68kghdslwx",
};
const OTHER = {
  hex: "2293c053dd844b5cdfdaf577c34501c6b87602e7ef889236817cc3b9b9",
  dRepId: "drep1y2fuq57as394eh7674mux3gpc6u8vqh8a7yfyd5p0npmnwg4aj6j8",
};

const entry = (hex: string, overrides: Partial<APIDRep> = {}): APIDRep => ({
  hex,
  deposit: "500000000",
  eActive: 674,
  active: "2026-12-16T09:52:49.000Z",
  retired: null,
  registered: "2026-09-28T10:57:41.000Z",
  meta: { givenName: "Army of Spies" },
  ...overrides,
});

const retiredEntry = (hex: string) =>
  entry(hex, { retired: "2025-08-19T02:26:43.000Z", meta: null, deposit: "0" });

const page = (dRepList: Array<APIDRep | null>, count: number): APIGetDRepList => ({
  count,
  pageNo: 1,
  limit: 50,
  dRepList,
});

const respondWith = (...pages: APIGetDRepList[]) => {
  const mocked = jest.mocked(network);
  mocked.mockReset();
  for (const data of pages) mocked.mockResolvedValueOnce({ data } as never);
};

const requestedParams = () => jest.mocked(network).mock.calls.map(([req]) => req.params);

describe("listDReps", () => {
  it("lists the registered DReps with their ID, name, last activity and registration date", async () => {
    respondWith(page([entry(ACTIVE.hex)], 1));

    expect(await listDReps(config, { search: "army", pageNo: 1, limit: 20 })).toEqual({
      dReps: [
        {
          dRepId: ACTIVE.dRepId,
          name: "Army of Spies",
          lastActivity: new Date("2026-12-16T09:52:49.000Z"),
          registeredAt: new Date("2026-09-28T10:57:41.000Z"),
          retired: false,
        },
      ],
    });
    expect(requestedParams()).toEqual([{ search: "army", pageNo: 1, limit: 20 }]);
    expect(jest.mocked(network).mock.calls[0][0]).not.toHaveProperty("timeout");
    expect(jest.mocked(network).mock.calls[0][0]).not.toHaveProperty("retry");
  });

  it.each([
    ["the DRep has no metadata", null],
    ["it is blank", { givenName: "  " }],
    ["it is not a text", { givenName: { "@value": "Army of Spies" } } as never],
  ])("omits the name when %s", async (_case, meta) => {
    respondWith(page([entry(ACTIVE.hex, { meta })], 1));

    const { dReps } = await listDReps(config);

    expect(dReps[0]).not.toHaveProperty("name");
  });

  it("never offers a retired DRep, even when the search returns it", async () => {
    respondWith(page([retiredEntry(RETIRED.hex), entry(OTHER.hex)], 2));

    const { dReps } = await listDReps(config, { search: "x" });

    expect(dReps.map(({ dRepId }) => dRepId)).toEqual([OTHER.dRepId]);
  });

  it("skips a page where every DRep is retired and goes on to the next page", async () => {
    respondWith(page([retiredEntry(RETIRED.hex)], 3), page([entry(OTHER.hex)], 3));

    const result = await listDReps(config, { limit: 1 });

    expect(result.dReps.map(({ dRepId }) => dRepId)).toEqual([OTHER.dRepId]);
    expect(result.nextPageNo).toBe(3);
    expect(requestedParams()).toEqual([
      { search: "", pageNo: 1, limit: 1 },
      { search: "", pageNo: 2, limit: 1 },
    ]);
  });

  it("stops after five skipped pages and returns an empty page with the next page number", async () => {
    respondWith(...Array.from({ length: 6 }, () => page([retiredEntry(RETIRED.hex)], 1000)));

    const result = await listDReps(config, { pageNo: 3, limit: 1 });

    expect(result).toEqual({ dReps: [], nextPageNo: 9 });
    expect(requestedParams().map(params => (params as { pageNo: number }).pageNo)).toEqual([
      3, 4, 5, 6, 7, 8,
    ]);
  });

  it("reaches the next eligible DRep when the caller resumes after an empty page", async () => {
    respondWith(...Array.from({ length: 6 }, () => page([retiredEntry(RETIRED.hex)], 1000)));
    const { nextPageNo } = await listDReps(config, { limit: 1 });
    respondWith(page([entry(OTHER.hex)], 1000));

    const resumed = await listDReps(config, { pageNo: nextPageNo, limit: 1 });

    expect(resumed.dReps.map(({ dRepId }) => dRepId)).toEqual([OTHER.dRepId]);
    expect(requestedParams()).toEqual([{ search: "", pageNo: 7, limit: 1 }]);
  });

  it("ignores an empty row", async () => {
    respondWith(page([null, entry(ACTIVE.hex)], 2));

    const { dReps } = await listDReps(config);

    expect(dReps.map(({ dRepId }) => dRepId)).toEqual([ACTIVE.dRepId]);
  });

  it("gives the next page number from the backend count, not from the filtered rows", async () => {
    respondWith(page([entry(ACTIVE.hex)], 120));

    expect((await listDReps(config, { limit: 50 })).nextPageNo).toBe(2);
  });

  it("treats a DRep without a retired date as registered", async () => {
    const { retired: _omitted, ...withoutRetired } = entry(ACTIVE.hex);
    respondWith(page([withoutRetired], 1));

    const { dReps } = await listDReps(config);

    expect(dReps.map(({ retired }) => retired)).toEqual([false]);
  });

  it.each([0, -3])("asks for at least one DRep per page when the limit is %s", async limit => {
    respondWith(page([], 0));

    await listDReps(config, { limit });

    expect(requestedParams()).toEqual([{ search: "", pageNo: 1, limit: 1 }]);
  });

  it("ends the list on the last page", async () => {
    respondWith(page([entry(ACTIVE.hex)], 51));

    const result = await listDReps(config, { pageNo: 2, limit: 50 });

    expect(result).not.toHaveProperty("nextPageNo");
  });

  it("returns an empty last page as empty", async () => {
    respondWith(page([], 0));

    expect(await listDReps(config)).toEqual({ dReps: [] });
  });

  it("asks the backend for no more than its maximum page size", async () => {
    respondWith(page([], 0));

    await listDReps(config, { limit: 500 });

    expect(requestedParams()).toEqual([{ search: "", pageNo: 1, limit: 50 }]);
  });

  it("ignores an entry whose ID the wallet cannot read", async () => {
    respondWith(page([entry("zz"), entry(ACTIVE.hex)], 2));

    const { dReps } = await listDReps(config);

    expect(dReps.map(({ dRepId }) => dRepId)).toEqual([ACTIVE.dRepId]);
  });

  it("throws on a backend failure instead of returning an empty list", async () => {
    jest.mocked(network).mockReset();
    jest.mocked(network).mockRejectedValueOnce(new Error("boom"));

    await expect(listDReps(config)).rejects.toThrow(/page 1 failed.*boom/);
  });

  it.each([
    ["without a DRep list", { error: "nope" }],
    ["without a count", { dRepList: [] }],
    ["with a negative count", { dRepList: [], count: -1 }],
    ["with a count that is not an integer", { dRepList: [], count: 1.5 }],
    ["with a count that is not a number", { dRepList: [], count: "2" }],
  ])("throws on a response %s", async (_name, data) => {
    jest.mocked(network).mockReset();
    jest.mocked(network).mockResolvedValueOnce({ data } as never);

    await expect(listDReps(config)).rejects.toThrow("no dRepList or no valid count");
  });

  it("tells which page failed when it fails after a skipped page", async () => {
    respondWith(page([retiredEntry(RETIRED.hex)], 3));
    jest.mocked(network).mockRejectedValueOnce(new Error("boom"));

    const error = await listDReps(config, { limit: 1 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(CardanoDRepListError);
    expect((error as CardanoDRepListError).pageNo).toBe(2);
    expect((error as CardanoDRepListError).cause).toEqual(new Error("boom"));
  });
});

describe("getDRep", () => {
  it("finds a DRep by its ID", async () => {
    respondWith(page([entry(ACTIVE.hex)], 1));

    expect(await getDRep(config, ACTIVE.dRepId)).toMatchObject({
      dRepId: ACTIVE.dRepId,
      name: "Army of Spies",
      retired: false,
    });
    expect(requestedParams()).toEqual([{ search: ACTIVE.dRepId, pageNo: 1, limit: 50 }]);
  });

  it("searches by the lower-case ID", async () => {
    respondWith(page([entry(ACTIVE.hex)], 1));

    await getDRep(config, ACTIVE.dRepId.toUpperCase());

    expect(requestedParams()).toEqual([{ search: ACTIVE.dRepId, pageNo: 1, limit: 50 }]);
  });

  it("returns a retired DRep as retired", async () => {
    respondWith(page([retiredEntry(RETIRED.hex)], 1));

    expect(await getDRep(config, RETIRED.dRepId)).toMatchObject({
      dRepId: RETIRED.dRepId,
      retired: true,
    });
  });

  it("ignores a result for another ID", async () => {
    respondWith(page([entry(OTHER.hex)], 1));

    expect(await getDRep(config, ACTIVE.dRepId)).toBeUndefined();
  });

  it("returns undefined when the backend does not know the DRep", async () => {
    respondWith(page([], 0));

    expect(await getDRep(config, ACTIVE.dRepId)).toBeUndefined();
  });

  it("throws on an invalid ID without calling the backend", async () => {
    jest.mocked(network).mockReset();

    await expect(getDRep(config, "drep1invalid")).rejects.toThrow();
    expect(network).not.toHaveBeenCalled();
  });
});

describe("withDRepStatus", () => {
  const delegation = (dRepHex: string | undefined): CardanoDelegation => ({
    status: true,
    deposit: "2000000",
    poolId: undefined,
    ticker: undefined,
    name: undefined,
    dRepHex,
    rewards: new BigNumber(0),
  });

  it("marks a delegation to a retired DRep as retired", async () => {
    respondWith(page([retiredEntry(RETIRED.hex)], 1));

    expect(await withDRepStatus(config, delegation(RETIRED.hex))).toMatchObject({
      dRepRetired: true,
    });
  });

  it("adds the registration date of a registered DRep", async () => {
    respondWith(page([entry(ACTIVE.hex)], 1));

    expect(await withDRepStatus(config, delegation(ACTIVE.hex))).toMatchObject({
      dRepRetired: false,
      dRepRegisteredAt: "2026-09-28T10:57:41.000Z",
    });
  });

  it.each([
    ["missing", null],
    ["unreadable", "soon"],
  ])("leaves a %s registration date unknown", async (_name, registered) => {
    respondWith(page([entry(ACTIVE.hex, { registered })], 1));

    const result = await withDRepStatus(config, delegation(ACTIVE.hex));

    expect(result).toMatchObject({ dRepRetired: false });
    expect(result).not.toHaveProperty("dRepRegisteredAt");
  });

  it("sends the lookup once, with a short timeout", async () => {
    respondWith(page([entry(ACTIVE.hex)], 1));

    await withDRepStatus(config, delegation(ACTIVE.hex));

    expect(network).toHaveBeenCalledTimes(1);
    expect(network).toHaveBeenCalledWith(
      expect.objectContaining({ timeout: 10_000, retry: false }),
    );
  });

  it("leaves the DRep status unknown when the lookup fails", async () => {
    jest.mocked(network).mockReset();
    jest.mocked(network).mockRejectedValueOnce(new Error("boom"));
    const original = delegation(ACTIVE.hex);

    expect(await withDRepStatus(config, original)).toBe(original);
  });

  it("leaves the DRep status unknown when the backend does not know the DRep", async () => {
    respondWith(page([], 0));
    const original = delegation(ACTIVE.hex);

    expect(await withDRepStatus(config, original)).toBe(original);
  });

  it.each([
    ["no delegation", undefined],
    ["no vote delegation", delegation(undefined)],
    ["Always Abstain", delegation("2")],
    ["Always No Confidence", delegation("3")],
  ])("does not call the backend for %s", async (_name, original) => {
    jest.mocked(network).mockReset();

    expect(await withDRepStatus(config, original)).toBe(original);
    expect(network).not.toHaveBeenCalled();
  });
});
