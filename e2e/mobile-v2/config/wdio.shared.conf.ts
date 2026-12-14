import { setEnv } from "@shared/env";
import { rmSync } from "node:fs";
import { initBridge, closeBridge } from "@e2e-mobile/bridge/server";
import { SpeculosUtils } from "@e2e-mobile/utils/SpeculosUtils";
import { releaseOrphanedSpeculos } from "@e2e-mobile/utils/SpeculosTrackingFile";
import { TimingService } from "@e2e-mobile/services/TimingService";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import {
  APPIUM_BIN,
  APPIUM_HOME,
  ensureAppiumDriverForPlatform,
  ensureAppiumServer,
  ensurePrebuiltWda,
} from "@e2e-mobile/utils/AppiumDrivers";

import { applyDefaultTestMetadata } from "@e2e-mobile/utils/AllureUtils";
import {
  clearDeviceLogs,
  setLastRetry,
  startVideoIfLastRetry,
  stopVideoRecording,
} from "@e2e-mobile/utils/DeviceArtifacts";
import {
  captureBridgeEnvironmentOnce,
  finalizeEnvironmentFile,
  prepareEnvironmentFile,
} from "@e2e-mobile/utils/EnvironmentFile";
import { captureFailureDiagnostics } from "@e2e-mobile/utils/FailureDiagnostics";
import { resetLastMergedFeatureFlags } from "@e2e-mobile/utils/InitialisationManager";
import {
  installStderrCapture,
  resetStderrCapture,
  uninstallStderrCapture,
} from "@e2e-mobile/utils/LoggingUtils";

import type { ActiveAppInfo } from "webdriverio";

const ARTIFACTS_PATH = "artifacts";
const NANO_APP_CATALOG_PATH = `${ARTIFACTS_PATH}/appVersion/nano-app-catalog.json`;
const INSTANCES_COUNT = Number(process.env.E2E_WDIO_INSTANCES) || 1;
const IS_INSPECT_ENABLED = process.argv.includes("--inspect-wdio");

export const baseConfig: WebdriverIO.Config = {
  //
  // ====================
  // Runner Configuration
  // ====================
  // WebdriverIO supports running e2e tests as well as unit and component tests.
  runner: "local",
  tsConfigPath: "../tsconfig.json",
  //
  // ==================
  // Specify Test Files
  // ==================
  // Define which test specs should run. The pattern is relative to the directory
  // of the configuration file being run.
  //
  // The specs are defined as an array of spec files (optionally using wildcards
  // that will be expanded). The test for each spec file will be run in a separate
  // worker process. In order to have a group of spec files run in the same worker
  // process simply enclose them in an array within the specs array.
  //
  // The path of the spec files will be resolved relative from the directory of
  // of the config file unless it's absolute.
  //
  specs: ["../specs/**/*.spec.ts"],
  //
  // Patterns to exclude.
  //
  exclude: ["../specs/**/*.skip.spec.ts"],
  //
  // ============
  // Capabilities
  // ============
  // Define your capabilities here. WebdriverIO can run multiple capabilities at the same
  // time. Depending on the number of capabilities, WebdriverIO launches several test
  // sessions. Within your capabilities you can overwrite the spec and exclude options in
  // order to group specific specs to a specific capability.
  //
  // First, you can define how many instances should be started at the same time. Let's
  // say you have 3 different capabilities (Chrome, Firefox, and Safari) and you have
  // set maxInstances to 1; wdio will spawn 3 processes. Therefore, if you have 10 spec
  // files and you set maxInstances to 10, all spec files will get tested at the same time
  // and 30 processes will get spawned. The property handles how many capabilities
  // from the same test should run tests.
  //
  maxInstances: INSTANCES_COUNT,
  //
  // If you have trouble getting all important capabilities together, check out the
  // Sauce Labs platform configurator - a great tool to configure your capabilities:
  // https://saucelabs.com/platform/platform-configurator
  //
  // NOTE: This is just a place holder and will be overwritten by each specific configuration
  capabilities: [],
  //
  execArgv: IS_INSPECT_ENABLED ? ["--inspect"] : [],
  //
  // ===================
  // Test Configurations
  // ===================
  // Define all options that are relevant for the WebdriverIO instance here
  //
  // Level of logging verbosity: trace | debug | info | warn | error | silent
  logLevel: "info",
  // outputDir: `${ARTIFACTS_PATH}/logs`,
  //
  // Set specific log levels per logger
  // loggers:
  // - webdriver, webdriverio
  // - @wdio/browserstack-service, @wdio/lighthouse-service, @wdio/sauce-service
  // - @wdio/mocha-framework, @wdio/jasmine-framework
  // - @wdio/local-runner
  // - @wdio/sumologic-reporter
  // - @wdio/cli, @wdio/config, @wdio/utils
  // Level of logging verbosity: trace | debug | info | warn | error | silent
  // logLevels: {
  //     webdriver: 'info',
  //     '@wdio/appium-service': 'info'
  // },
  //
  // If you only want to run your tests until a specific amount of tests have failed use
  // bail (default is 0 - don't bail, run all tests).
  bail: 0,
  //
  // Set a base URL in order to shorten url command calls. If your `url` parameter starts
  // with `/`, the base url gets prepended, not including the path portion of your baseUrl.
  // If your `url` parameter starts without a scheme or `/` (like `some/path`), the base url
  // gets prepended directly.
  // baseUrl: 'http://localhost:8080',
  //
  // Default timeout for all waitFor* commands.
  waitforTimeout: TIMEOUT.medium,
  waitforInterval: 1_000,
  //
  // Default timeout in milliseconds for request
  // if browser driver or grid doesn't send response
  // first session can take longer due to installing drivers
  connectionRetryTimeout: 300_000,
  //
  // Default request retries count
  connectionRetryCount: 2,
  //
  // Test runner services
  // Services take over a specific job you don't want to take care of. They enhance
  // your test setup with almost no effort. Unlike plugins, they don't add new
  // commands. Instead, they hook themselves up into the test process.
  services: [
    ...Array.from({ length: INSTANCES_COUNT }, (_, i): [string, Record<string, unknown>] => [
      "appium",
      {
        command: APPIUM_BIN,
        args: {
          allowInsecure: "uiautomator2:chromedriver_autodownload",
          port: 4723 + i,
        },
      },
    ]),
    [TimingService, { outputPath: process.env.E2E_TIMING_OUTPUT_FILE }],
  ],
  // Framework you want to run your specs with.
  // The following are supported: Mocha, Jasmine, and Cucumber
  // see also: https://webdriver.io/docs/frameworks
  //
  // Make sure you have the wdio adapter package for the specific framework installed
  // before running any tests.
  framework: "mocha",
  //
  // The number of times to retry the entire specfile when it fails as a whole
  specFileRetries: process.env.CI ? 1 : 0,
  //
  // Delay in seconds between the spec file retry attempts
  // specFileRetriesDelay: 0,
  //
  // Whether or not retried spec files should be retried immediately or deferred to the end of the queue
  // specFileRetriesDeferred: false,
  //
  // Test reporter for stdout.
  // The only one supported by default is 'dot'
  // see also: https://webdriver.io/docs/dot-reporter
  reporters: [
    "spec",
    [
      "allure",
      {
        outputDir: `${ARTIFACTS_PATH}/allure/results`,
        disableWebdriverStepsReporting: true,
        disableWebdriverScreenshotsReporting: true,
        tmsLinkTemplate: "https://ledgerhq.atlassian.net/browse/{}",
        issueLinkTemplate: "https://ledgerhq.atlassian.net/browse/{}",
      },
    ],
  ],
  // Options to be passed to Mocha.
  // See the full list at http://mochajs.org/
  mochaOpts: {
    ui: "bdd",
    timeout: 360_000,
  },
  //
  // =====
  // Hooks
  // =====
  // WebdriverIO provides several hooks you can use to interfere with the test process in order to enhance
  // it and to build services around it. You can either apply a single function or an array of
  // methods to it. If one of them returns with a promise, WebdriverIO will wait until that promise got
  // resolved to continue.
  /**
   * Gets executed once before all workers get launched.
   * @param {object} config wdio configuration object
   * @param {Array.<Object>} capabilities list of capabilities details
   */
  onPrepare: async function (config, capabilities: WebdriverIO.Capabilities[]) {
    rmSync(NANO_APP_CATALOG_PATH, { force: true });
    rmSync(`${ARTIFACTS_PATH}/allure`, { recursive: true, force: true });
    process.env.APPIUM_HOME = APPIUM_HOME;
    await ensureAppiumServer();

    const platformName = String(capabilities[0].platformName);
    await ensureAppiumDriverForPlatform(platformName);
    if (platformName === "iOS") {
      await ensurePrebuiltWda();
    }

    await releaseOrphanedSpeculos();
    await prepareEnvironmentFile(capabilities);
  },
  // /**
  //  * Gets executed before a worker process is spawned and can be used to initialize specific service
  //  * for that worker as well as modify runtime environments in an async fashion.
  //  * @param  {string} cid      capability id (e.g 0-0)
  //  * @param  {object} caps     object containing capabilities for session that will be spawn in the worker
  //  * @param  {object} specs    specs to be run in the worker process
  //  * @param  {object} args     object that will be merged with the main configuration once worker is initialized
  //  * @param  {object} execArgv list of string arguments passed to the worker process
  //  */
  // onWorkerStart: async function (cid, caps, specs, args, execArgv) {
  // },
  /**
   * Gets executed just after a worker process has exited.
   * @param  {string} cid      capability id (e.g 0-0)
   * @param  {number} exitCode 0 - success, 1 - fail
   * @param  {object} specs    specs to be run in the worker process
   * @param  {number} retries  number of retries used
   */
  // onWorkerEnd: function (cid, exitCode, specs, retries) {
  // },
  /**
   * Gets executed just before initialising the webdriver session and test framework. It allows you
   * to manipulate configurations depending on the capability or spec.
   * @param {object} config wdio configuration object
   * @param {Array.<Object>} capabilities list of capabilities details
   * @param {Array.<String>} specs List of spec file paths that are to be run
   * @param {string} cid worker id (e.g. 0-0)
   */
  beforeSession: async function (config, capabilities: WebdriverIO.Capabilities, specs, cid) {
    process.env.MOCK = "";
    setEnv("DISABLE_APP_VERSION_REQUIREMENTS", true);
    setEnv("E2E_NANO_APP_VERSION_PATH", NANO_APP_CATALOG_PATH);

    SpeculosUtils.resetSpeculosDevices();
    installStderrCapture();
    const { websocketPort, wsToken, isLastRetry } = capabilities["custom:capa"];
    setLastRetry(Boolean(isLastRetry));
    initBridge({ port: websocketPort, token: wsToken });
  },
  /**
   * Gets executed before test execution begins. At this point you can access to all global
   * variables like `browser`. It is the perfect place to define custom commands.
   * @param {Array.<Object>} capabilities list of capabilities details
   * @param {Array.<String>} specs        List of spec file paths that are to be run
   * @param {object}         browser      instance of created browser/device session
   */
  before: async function (capabilities, specs, browser) {
    driver.addCommand(
      "getAppIdentifier",
      async function (this: WebdriverIO.Browser): Promise<string> {
        // `this` refers to the `browser` scope
        if (this.isAndroid) {
          const packageName = await this.getCurrentPackage();
          return packageName;
        } else {
          const appInfo: ActiveAppInfo = await this.execute("mobile: activeAppInfo");
          return appInfo.bundleId;
        }
      },
    );
  },
  /**
   * Runs before a WebdriverIO command gets executed.
   * @param {string} commandName hook command name
   * @param {Array} args arguments that command would receive
   */
  // beforeCommand: function (commandName, args) {
  // },
  /**
   * Hook that gets executed before the suite starts
   * @param {object} suite suite details
   */
  // beforeSuite: function (suite) {
  // },
  /**
   * Function to be executed before a test (in Mocha/Jasmine) starts.
   */
  beforeTest: async function (test) {
    resetStderrCapture();
    resetLastMergedFeatureFlags();
    await applyDefaultTestMetadata(test.file);
    await clearDeviceLogs();
    await startVideoIfLastRetry();
  },
  /**
   * Hook that gets executed _before_ a hook within the suite starts (e.g. runs before calling
   * beforeEach in Mocha)
   */
  // beforeHook: function (test, context, hookName) {
  // },
  /**
   * Hook that gets executed _after_ a hook within the suite starts (e.g. runs after calling
   * afterEach in Mocha)
   */
  afterHook: async function (_test, _context, { passed }) {
    if (!passed) {
      await stopVideoRecording(true);
      await captureFailureDiagnostics();
    }
  },
  /**
   * Function to be executed after a test (in Mocha/Jasmine only)
   * @param {object}  test             test object
   * @param {object}  context          scope object the test was executed with
   * @param {Error}   result.error     error object in case the test fails, otherwise `undefined`
   * @param {*}       result.result    return object of test function
   * @param {number}  result.duration  duration of test
   * @param {boolean} result.passed    true if test has passed, otherwise false
   * @param {object}  result.retries   information about spec related retries, e.g. `{ attempts: 0, limit: 0 }`
   */
  afterTest: async function (_test, _context, { passed }) {
    await stopVideoRecording(!passed);
    if (!passed) {
      await captureFailureDiagnostics();
    }
  },
  /**
   * Hook that gets executed after the suite has ended
   * @param {object} suite suite details
   */
  // afterSuite: function (suite) {
  // },
  /**
   * Runs after a WebdriverIO command gets executed
   * @param {string} commandName hook command name
   * @param {Array} args arguments that command would receive
   * @param {number} result 0 - command success, 1 - command error
   * @param {object} error error object if any
   */
  // afterCommand: async function (commandName, args, result, error) {
  // },
  /**
   * Gets executed after all tests are done. You still have access to all global variables from
   * the test.
   * @param {number} result 0 - test pass, 1 - test fail
   * @param {Array.<Object>} capabilities list of capabilities details
   * @param {Array.<String>} specs List of spec file paths that ran
   */
  after: async function (result, capabilities, specs) {
    try {
      await captureBridgeEnvironmentOnce();
    } finally {
      await SpeculosUtils.removeSpeculosAndDeregisterKnownSpeculos();
    }
  },
  /**
   * Gets executed right after terminating the webdriver session.
   * @param {object} config wdio configuration object
   * @param {Array.<Object>} capabilities list of capabilities details
   * @param {Array.<String>} specs List of spec file paths that ran
   */
  afterSession: async function (config, capabilities, specs) {
    uninstallStderrCapture();
    await closeBridge();
  },
  /**
   * Gets executed after all workers got shut down and the process is about to exit. An error
   * thrown in the onComplete hook will result in the test run failing.
   * @param {object} exitCode 0 - success, 1 - fail
   * @param {object} config wdio configuration object
   * @param {Array.<Object>} capabilities list of capabilities details
   * @param {<Object>} results object containing test results
   */
  onComplete: async function (exitCode, config, capabilities, results) {
    await finalizeEnvironmentFile();
    await releaseOrphanedSpeculos();
  },
  /**
   * Gets executed when a refresh happens.
   * @param {string} oldSessionId session ID of the old session
   * @param {string} newSessionId session ID of the new session
   */
  // onReload: function(oldSessionId, newSessionId) {
  // }
  /**
   * Hook that gets executed before a WebdriverIO assertion happens.
   * @param {object} params information about the assertion to be executed
   */
  // beforeAssertion: function(params) {
  // }
  /**
   * Hook that gets executed after a WebdriverIO assertion happened.
   * @param {object} params information about the assertion that was executed, including its results
   */
  // afterAssertion: function(params) {
  // }
};
