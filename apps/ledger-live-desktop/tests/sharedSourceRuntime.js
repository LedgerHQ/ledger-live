const path = require("path");

const resolveFrom = (fromPackageDir, request) =>
  require.resolve(request, { paths: [fromPackageDir] });
const packageDir = (fromPackageDir, name) =>
  path.dirname(resolveFrom(fromPackageDir, `${name}/package.json`));

const jestDir = packageDir(__dirname, "jest");
const jestCoreDir = packageDir(jestDir, "@jest/core");
const jestRunnerDir = packageDir(jestCoreDir, "jest-runner");
const Runtime = require(resolveFrom(jestRunnerDir, "jest-runtime")).default;

class WorkerSourceCache extends Map {
  clear() {}
}

const workerSources = new WorkerSourceCache();

class SharedSourceRuntime extends Runtime {
  constructor(
    config,
    environment,
    resolver,
    transformer,
    cacheFS,
    coverageOptions,
    testPath,
    globalConfig,
  ) {
    const filesCanChange = Boolean(globalConfig?.watch || globalConfig?.watchAll);
    if (!filesCanChange) for (const [file, source] of cacheFS) workerSources.set(file, source);
    super(
      config,
      environment,
      resolver,
      transformer,
      filesCanChange ? cacheFS : workerSources,
      coverageOptions,
      testPath,
      globalConfig,
    );
  }
}

module.exports = SharedSourceRuntime;
