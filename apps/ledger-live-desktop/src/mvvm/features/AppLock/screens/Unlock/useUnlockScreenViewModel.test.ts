import { act, renderHook } from "tests/testSetup";
import { useHardReset } from "~/renderer/reset";
import { restoreSponsoredRents } from "~/renderer/sponsoredRents";
import { hasBeenDecrypted, isEncryptionKeyCorrect, setEncryptionKey } from "~/renderer/storage";
import { useUnlockScreenViewModel } from "./useUnlockScreenViewModel";

jest.mock("~/renderer/sponsoredRents", () => ({ restoreSponsoredRents: jest.fn() }));

jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  getKey: jest.fn().mockResolvedValue([]),
  hasBeenDecrypted: jest.fn(),
  isEncryptionKeyCorrect: jest.fn(),
  setEncryptionKey: jest.fn(),
}));

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual("~/renderer/reset"),
  useHardReset: jest.fn(),
}));

describe("useUnlockScreenViewModel", () => {
  const hardResetMock = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    hardResetMock.mockResolvedValue(undefined);
    jest.mocked(useHardReset).mockReturnValue(hardResetMock);
  });

  it("disables submit when password is empty and enables it when non-empty", () => {
    const { result } = renderHook(() => useUnlockScreenViewModel(), {
      initialState: { application: { isLocked: true } },
    });

    expect(result.current.isLocked).toBe(true);
    expect(result.current.isSubmitEnabled).toBe(false);

    act(() => {
      result.current.onPasswordChange("secret");
    });

    expect(result.current.password).toBe("secret");
    expect(result.current.isSubmitEnabled).toBe(true);
  });

  it("resets isHardResetting when hardReset rejects", async () => {
    hardResetMock.mockRejectedValueOnce(new Error("reset failed"));

    const { result } = renderHook(() => useUnlockScreenViewModel(), {
      initialState: { application: { isLocked: true } },
    });

    act(() => {
      result.current.onOpenHardReset();
    });
    expect(result.current.isHardResetOpen).toBe(true);

    await act(async () => {
      await result.current.onConfirmHardReset();
    });

    expect(hardResetMock).toHaveBeenCalledTimes(1);
    expect(result.current.isHardResetting).toBe(false);
  });

  it("sets hasWrongPassword and clears password when encryption key check fails", async () => {
    jest.mocked(hasBeenDecrypted).mockResolvedValue(true);
    jest.mocked(isEncryptionKeyCorrect).mockResolvedValue(false);

    const { result } = renderHook(() => useUnlockScreenViewModel(), {
      initialState: { application: { isLocked: true } },
    });

    act(() => {
      result.current.onPasswordChange("wrong");
    });

    await act(async () => {
      await result.current.onSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent<HTMLFormElement>);
    });

    expect(result.current.hasWrongPassword).toBe(true);
    expect(result.current.password).toBe("");
    expect(setEncryptionKey).not.toHaveBeenCalled();
    expect(restoreSponsoredRents).not.toHaveBeenCalled();
  });

  it("restores the saved Tronify rents once the password decrypts the app data", async () => {
    jest.mocked(hasBeenDecrypted).mockResolvedValue(false);
    jest.mocked(setEncryptionKey).mockResolvedValue();

    const { result } = renderHook(() => useUnlockScreenViewModel(), {
      initialState: { application: { isLocked: true } },
    });

    act(() => {
      result.current.onPasswordChange("secret");
    });

    await act(async () => {
      await result.current.onSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent<HTMLFormElement>);
    });

    expect(setEncryptionKey).toHaveBeenCalledWith("secret");
    expect(restoreSponsoredRents).toHaveBeenCalledTimes(1);
  });

  it("restores the saved Tronify rents when an earlier attempt decrypted the app data but failed after", async () => {
    jest.mocked(hasBeenDecrypted).mockResolvedValue(true);
    jest.mocked(isEncryptionKeyCorrect).mockResolvedValue(true);

    const { result } = renderHook(() => useUnlockScreenViewModel(), {
      initialState: { application: { isLocked: true } },
    });

    act(() => {
      result.current.onPasswordChange("secret");
    });

    await act(async () => {
      await result.current.onSubmit({
        preventDefault: jest.fn(),
      } as unknown as React.FormEvent<HTMLFormElement>);
    });

    expect(setEncryptionKey).not.toHaveBeenCalled();
    expect(restoreSponsoredRents).toHaveBeenCalledTimes(1);
  });
});
