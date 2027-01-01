import Foundation
import Testing

@testable import NativePerformanceCore

struct ProcessStartTimeTests {
  @Test func convertsTheKernelStartTimeToUnixMilliseconds() {
    let startTime = timeval(tv_sec: 1_700_000_000, tv_usec: 123_456)

    #expect(ProcessStartTime.milliseconds(from: startTime) == 1_700_000_000_123)
  }

  @Test func readsWhenTheCurrentProcessStarted() throws {
    let nowMs = Date().timeIntervalSince1970 * 1000

    let startTime = try #require(ProcessStartTime.read())

    #expect(startTime <= nowMs)
    #expect(startTime > nowMs - 3_600_000)
  }

  @Test func readsNothingForAProcessThatDoesNotExist() {
    #expect(ProcessStartTime.read(pid: -1) == nil)
  }
}
