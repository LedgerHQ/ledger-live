import { promisifyUiHandler, type UiCallbacks } from "../promisifyUiHandler";

function captureCallbacks() {
  const ref: { callbacks?: UiCallbacks<string> } = {};
  const invokeUi = (cb: UiCallbacks<string>) => {
    ref.callbacks = cb;
  };
  return { ref, invokeUi };
}

describe("promisifyUiHandler", () => {
  it("resolves with the UI result and calls onSuccess once", async () => {
    let captured: UiCallbacks<string> | undefined;
    const onSuccess = jest.fn();
    const onFail = jest.fn();

    const promise = promisifyUiHandler<string>({
      invokeUi: cb => {
        captured = cb;
      },
      onSuccess,
      onFail,
    });

    captured!.onSuccess("ok");

    await expect(promise).resolves.toBe("ok");
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onFail).not.toHaveBeenCalled();
  });

  it("applies mapResult to the resolved value", async () => {
    let captured: UiCallbacks<string> | undefined;

    const promise = promisifyUiHandler<string, number>({
      invokeUi: cb => {
        captured = cb;
      },
      mapResult: value => value.length,
    });

    captured!.onSuccess("hello");

    await expect(promise).resolves.toBe(5);
  });

  it("rejects with the error and calls onFail on error", async () => {
    let captured: UiCallbacks<string> | undefined;
    const onSuccess = jest.fn();
    const onFail = jest.fn();
    const error = new Error("boom");

    const promise = promisifyUiHandler<string>({
      invokeUi: cb => {
        captured = cb;
      },
      onSuccess,
      onFail,
    });

    captured!.onError(error);

    await expect(promise).rejects.toBe(error);
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("rejects with the default cancel error on cancel", async () => {
    let captured: UiCallbacks<string> | undefined;
    const onFail = jest.fn();

    const promise = promisifyUiHandler<string>({
      invokeUi: cb => {
        captured = cb;
      },
      onFail,
    });

    captured!.onCancel();

    await expect(promise).rejects.toThrow("User cancelled");
    expect(onFail).toHaveBeenCalledTimes(1);
  });

  it("rejects with a custom cancelError on cancel", async () => {
    let captured: UiCallbacks<string> | undefined;
    const customError = new Error("refused on device");

    const promise = promisifyUiHandler<string>({
      invokeUi: cb => {
        captured = cb;
      },
      cancelError: () => customError,
    });

    captured!.onCancel();

    await expect(promise).rejects.toBe(customError);
  });

  it("settles only once — later callbacks are ignored", async () => {
    let captured: UiCallbacks<string> | undefined;
    const onSuccess = jest.fn();
    const onFail = jest.fn();

    const promise = promisifyUiHandler<string>({
      invokeUi: cb => {
        captured = cb;
      },
      onSuccess,
      onFail,
    });

    captured!.onSuccess("first");
    captured!.onSuccess("second");
    captured!.onError(new Error("late error"));
    captured!.onCancel();

    await expect(promise).resolves.toBe("first");
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onFail).not.toHaveBeenCalled();
  });
  describe("when a callback throws", () => {
    it("rejects and tracks failure without tracking success when mapResult throws", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const onSuccess = jest.fn();
      const onFail = jest.fn();
      const promise = promisifyUiHandler<string, number>({
        invokeUi,
        onSuccess,
        onFail,
        mapResult: () => {
          throw new Error("mapping failed");
        },
      });

      ref.callbacks!.onSuccess("ok");

      await expect(promise).rejects.toThrow("mapping failed");
      expect(onSuccess).not.toHaveBeenCalled();
      expect(onFail).toHaveBeenCalledTimes(1);
    });

    it("rejects and tracks failure when onSuccess throws", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const onFail = jest.fn();
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onSuccess: () => {
          throw new Error("tracking failed");
        },
        onFail,
      });

      ref.callbacks!.onSuccess("ok");

      await expect(promise).rejects.toThrow("tracking failed");
      expect(onFail).toHaveBeenCalledTimes(1);
    });

    it("keeps the UI error when onFail throws on error", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const uiError = new Error("ui error");
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onFail: () => {
          throw new Error("tracking failed");
        },
      });

      expect(() => ref.callbacks!.onError(uiError)).not.toThrow();

      await expect(promise).rejects.toBe(uiError);
    });

    it("keeps the cancel error when onFail throws on cancel", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onFail: () => {
          throw new Error("tracking failed");
        },
      });

      ref.callbacks!.onCancel();

      await expect(promise).rejects.toThrow("User cancelled");
    });

    it("keeps the mapResult error when onFail also throws", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const promise = promisifyUiHandler<string, number>({
        invokeUi,
        onFail: () => {
          throw new Error("tracking failed");
        },
        mapResult: () => {
          throw new Error("mapping failed");
        },
      });

      ref.callbacks!.onSuccess("ok");

      await expect(promise).rejects.toThrow("mapping failed");
    });

    it("rejects and tracks failure when cancelError throws", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const onFail = jest.fn();
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onFail,
        cancelError: () => {
          throw new Error("cancel mapping failed");
        },
      });

      ref.callbacks!.onCancel();

      await expect(promise).rejects.toThrow("cancel mapping failed");
      expect(onFail).toHaveBeenCalledTimes(1);
    });

    it("rejects with an Error when a non-Error value is thrown", async () => {
      const { ref, invokeUi } = captureCallbacks();
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onSuccess: () => {
          throw "tracking failed";
        },
      });

      ref.callbacks!.onSuccess("ok");

      await expect(promise).rejects.toBeInstanceOf(Error);
      await expect(promise).rejects.toThrow("tracking failed");
    });

    it.each([
      ["a non-callable toString", { toString: 42 }],
      ["no prototype", Object.create(null)],
    ])("still settles when the thrown value has %s", async (_label, thrown) => {
      const { ref, invokeUi } = captureCallbacks();
      const promise = promisifyUiHandler<string>({
        invokeUi,
        onSuccess: () => {
          throw thrown;
        },
      });

      expect(() => ref.callbacks!.onSuccess("ok")).not.toThrow();

      await expect(promise).rejects.toThrow("Unknown error");
    });

    it("rejects and calls onFail when invokeUi throws synchronously", async () => {
      const onFail = jest.fn();
      const promise = promisifyUiHandler<string>({
        invokeUi: () => {
          throw new Error("ui crashed");
        },
        onFail,
      });

      await expect(promise).rejects.toThrow("ui crashed");
      expect(onFail).toHaveBeenCalledTimes(1);
    });

    it("rejects when a callback throws synchronously inside invokeUi", async () => {
      const promise = promisifyUiHandler<string>({
        invokeUi: cb => cb.onSuccess("ok"),
        onSuccess: () => {
          throw new Error("tracking failed");
        },
      });

      await expect(promise).rejects.toThrow("tracking failed");
    });
  });
});
