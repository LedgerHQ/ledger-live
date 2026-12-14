import { parseLocalManifests, toLocalApp } from "./parseLocalManifests";

describe("parseLocalManifests", () => {
  it("reads a single manifest", () => {
    expect(parseLocalManifests(JSON.stringify({ id: "my-dapp", name: "My dapp" }))).toEqual([
      { id: "my-dapp", name: "My dapp" },
    ]);
  });

  it("reads every manifest of a list", () => {
    expect(parseLocalManifests(JSON.stringify([{ id: "a" }, { id: "b" }]))).toEqual([
      { id: "a" },
      { id: "b" },
    ]);
  });

  it("drops the entries without an id", () => {
    expect(parseLocalManifests(JSON.stringify([{ id: "a" }, { name: "No id" }, 3, null]))).toEqual([
      { id: "a" },
    ]);
  });

  it("throws on a file that is not JSON", () => {
    expect(() => parseLocalManifests("not json")).toThrow(SyntaxError);
  });
});

describe("toLocalApp", () => {
  it("keeps the id, the name and the URL as text", () => {
    const manifest = { id: "my-dapp", name: "My dapp", url: new URL("http://localhost:3000/") };

    expect(toLocalApp(manifest)).toEqual({
      id: "my-dapp",
      name: "My dapp",
      url: "http://localhost:3000/",
    });
  });

  it("falls back on the id and an empty URL for a manifest that has neither", () => {
    expect(toLocalApp({ id: "my-dapp" })).toEqual({
      id: "my-dapp",
      name: "my-dapp",
      url: "",
    });
  });
});
