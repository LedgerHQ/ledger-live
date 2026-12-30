import Foundation
import Testing

@testable import NativePerformanceCore

struct ProcessStartTimeTests {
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
