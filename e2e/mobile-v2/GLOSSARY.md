# Mobile e2e glossary

## Language

**WDIO**:
WebdriverIO, the e2e framework for Ledger Wallet Mobile, driving the app through Appium.
_Avoid_: WebDriver, Appium suite

**Spec**:
One spec file: the unit selected by the CI filter and reported.
_Avoid_: test file, test

**Runner**:
A shared file that many **Specs** delegate to, holding the scenarios, steps and assertions they run.
_Avoid_: helper, test runner
