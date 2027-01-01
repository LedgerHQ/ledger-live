import Foundation

// A prewarmed or background launch may show the app much later: no start time then.
final class LaunchRecord {
  private let lock = NSLock()
  private var processStartTime: Double?

  func record(environment: [String: String], isInBackground: Bool, readProcessStartTime: () -> Double?) {
    let isPrewarmed = environment["ActivePrewarm"] == "1"
    guard !isPrewarmed, !isInBackground else { return }
    let startTime = readProcessStartTime()
    lock.withLock { processStartTime = startTime }
  }

  // Only the first JS run of the process reads it: a JS restart (RNRestart) does not start the process.
  func consumeProcessStartTime() -> Double? {
    lock.withLock {
      let startTime = processStartTime
      processStartTime = nil
      return startTime
    }
  }
}
