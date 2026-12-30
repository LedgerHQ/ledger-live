import Testing

@testable import NativePerformanceCore

struct LaunchRecordTests {
  private let record = LaunchRecord()

  @Test func givesTheStartTimeOfANormalLaunch() {
    record.record(isPrewarmed: false, isInBackground: false, readProcessStartTime: { 1_700_000_000_000 })

    #expect(record.consumeProcessStartTime() == 1_700_000_000_000)
  }

  @Test func givesTheStartTimeToTheFirstReadOnly() {
    record.record(isPrewarmed: false, isInBackground: false, readProcessStartTime: { 1_700_000_000_000 })
    _ = record.consumeProcessStartTime()

    #expect(record.consumeProcessStartTime() == nil)
  }

  @Test(arguments: [(true, false), (false, true)])
  func recordsNoStartTimeForAPrewarmedOrBackgroundLaunch(isPrewarmed: Bool, isInBackground: Bool) {
    var startTimeRead = false
    record.record(isPrewarmed: isPrewarmed, isInBackground: isInBackground) {
      startTimeRead = true
      return 1_700_000_000_000
    }

    #expect(record.consumeProcessStartTime() == nil)
    #expect(!startTimeRead)
  }

  @Test func recordsNoStartTimeWhenTheSystemCannotTellIt() {
    record.record(isPrewarmed: false, isInBackground: false, readProcessStartTime: { nil })

    #expect(record.consumeProcessStartTime() == nil)
  }
}
