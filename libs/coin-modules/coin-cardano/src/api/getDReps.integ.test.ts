import { cardanoDefaults } from "../config";
import { voteTargetFromBackend } from "../logic/voteTarget";
import { fetchDRepList, MAX_DREP_PAGE_SIZE } from "./getDReps";

const config = cardanoDefaults.cardano;

describe("fetchDRepList (integration)", () => {
  it("returns a page of DReps with the requested size", async () => {
    const page = await fetchDRepList(config, "", 1, 3);

    expect(page.count).toBeGreaterThan(3);
    expect(page.dRepList).toHaveLength(3);
    for (const entry of page.dRepList) {
      expect(voteTargetFromBackend(entry?.hex)).toMatchObject({ type: "drep" });
    }
  }, 30000);

  it("accepts the largest page size", async () => {
    const page = await fetchDRepList(config, "", 1, MAX_DREP_PAGE_SIZE);

    expect(page.dRepList).toHaveLength(MAX_DREP_PAGE_SIZE);
  }, 30000);

  it("finds a DRep by its CIP-129 ID", async () => {
    // A DRep past the first page, so an ignored search cannot pass the test.
    const all = await fetchDRepList(config, "", 3, MAX_DREP_PAGE_SIZE);
    const [wanted] = all.dRepList;
    const target = voteTargetFromBackend(wanted?.hex);
    if (target?.type !== "drep") throw new Error("the DRep has no valid hex");

    const found = await fetchDRepList(config, target.dRepId, 1, MAX_DREP_PAGE_SIZE);

    expect(found.count).toBeLessThan(all.count);
    expect(found.dRepList.map(entry => entry?.hex)).toContain(wanted?.hex);
  }, 30000);
});
