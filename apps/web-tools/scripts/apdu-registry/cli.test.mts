describe("cli", () => {
  const previousExitCode = process.exitCode;

  afterEach(() => {
    process.exitCode = previousExitCode;
  });

  it("should run the CLI with the process arguments and set its exit code", () => {
    const io = { kind: "node-io" };
    const runCli = jest.fn(() => 3);
    jest.isolateModules(() => {
      jest.doMock("./runCli.mts", () => ({ runCli }));
      jest.doMock("./io.mts", () => ({ createNodeIo: () => io }));
      jest.requireActual("./cli.mts");
    });
    expect(runCli).toHaveBeenCalledWith(
      process.argv.slice(2),
      process.env,
      process.cwd(),
      io,
      console,
    );
    expect(process.exitCode).toBe(3);
  });
});
