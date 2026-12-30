import Testing

@testable import NativePerformanceCore

struct LaunchRecordTests {
  private let record = LaunchRecord()
  private let normalLaunch: [String: String] = ["HOME": "/var/mobile"]

  @Test func givesTheStartTimeOfANormalLaunch() {
    record.record(environment: normalLaunch, isInBackground: false, readProcessStartTime: { 1_700_000_000_000 })

    #expect(record.consumeProcessStartTime() == 1_700_000_000_000)
  }

  @Test func givesTheStartTimeToTheFirstReadOnly() {
    record.record(environment: normalLaunch, isInBackground: false, readProcessStartTime: { 1_700_000_000_000 })
    _ = record.consumeProcessStartTime()

    #expect(record.consumeProcessStartTime() == nil)
  }

  @Test(arguments: [
    (["ActivePrewarm": "1"], false),
    ([:], true),
  ])
  func recordsNoStartTimeForAPrewarmedOrBackgroundLaunch(environment: [String: String], isInBackground: Bool) {
    var startTimeRead = false
    record.record(environment: environment, isInBackground: isInBackground) {
      startTimeRead = true
      return 1_700_000_000_000
    }

    #expect(record.consumeProcessStartTime() == nil)
    #expect(!startTimeRead)
  }

  @Test func treatsALaunchAsPrewarmedOnlyWhenTheSystemSaysSo() {
    record.record(environment: ["ActivePrewarm": "0"], isInBackground: false, readProcessStartTime: { 1_700_000_000_000 })

    #expect(record.consumeProcessStartTime() == 1_700_000_000_000)
  }

  @Test func recordsNoStartTimeWhenTheSystemCannotTellIt() {
    record.record(environment: normalLaunch, isInBackground: false, readProcessStartTime: { nil })

    #expect(record.consumeProcessStartTime() == nil)
  }
}
