const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug", "trace"] as const;

export function expectSilentConsole(): void {
  let spies: jest.SpyInstance[] = [];

  beforeEach(() => {
    spies = CONSOLE_METHODS.map(method => jest.spyOn(console, method));
  });

  afterEach(() => {
    const calls = spies.flatMap(spy => spy.mock.calls);
    spies.forEach(spy => spy.mockRestore());
    expect(calls).toEqual([]);
  });
}
