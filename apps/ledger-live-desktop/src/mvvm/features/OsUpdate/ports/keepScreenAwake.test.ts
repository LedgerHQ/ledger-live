import { power } from "~/renderer/bridge";
import { keepScreenAwake } from "./keepScreenAwake";

jest.mock("~/renderer/bridge", () => ({
  power: { keepScreenAwake: jest.fn(), release: jest.fn() },
}));

const mockPower = jest.mocked(power);

describe("keepScreenAwake", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPower.release.mockResolvedValue(undefined);
  });

  it("keeps the screen awake until released, through its own blocker", async () => {
    mockPower.keepScreenAwake.mockResolvedValueOnce(7);

    const release = keepScreenAwake();
    expect(mockPower.release).not.toHaveBeenCalled();

    release();
    await Promise.resolve();
    await Promise.resolve();

    expect(mockPower.release).toHaveBeenCalledWith(7);
  });

  it("gives each caller its own blocker", async () => {
    mockPower.keepScreenAwake.mockResolvedValueOnce(1).mockResolvedValueOnce(2);

    const releaseFirst = keepScreenAwake();
    keepScreenAwake();

    releaseFirst();
    await Promise.resolve();
    await Promise.resolve();

    expect(mockPower.release).toHaveBeenCalledTimes(1);
    expect(mockPower.release).toHaveBeenCalledWith(1);
  });

  it("releases nothing when the screen could not be kept awake", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    mockPower.keepScreenAwake.mockRejectedValueOnce(new Error("ipc failed"));

    keepScreenAwake()();
    await Promise.resolve();
    await Promise.resolve();

    expect(mockPower.release).not.toHaveBeenCalled();
  });
});
