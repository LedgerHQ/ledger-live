import { createMMKV } from "react-native-mmkv";
import { segmentPersistor } from "../segmentPersistor";

const segmentMmkvIndex = jest
  .mocked(createMMKV)
  .mock.calls.findIndex(([config]) => config?.id === "segment");
const segmentMmkv = jest.mocked(createMMKV).mock.results[segmentMmkvIndex].value;

describe("segmentPersistor", () => {
  it("reads back the state it saved", async () => {
    await segmentPersistor.set("context", { anonymousId: "a1", traits: { plan: "x" } });

    await expect(segmentPersistor.get("context")).resolves.toEqual({
      anonymousId: "a1",
      traits: { plan: "x" },
    });
  });

  it("returns undefined for a store never saved", async () => {
    await expect(segmentPersistor.get("never-saved")).resolves.toBeUndefined();
  });

  it("returns undefined for a value that is not JSON", async () => {
    segmentMmkv.set("corrupted", "{not json");

    await expect(segmentPersistor.get("corrupted")).resolves.toBeUndefined();
  });
});
