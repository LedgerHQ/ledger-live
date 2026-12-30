import Foundation

// A prewarmed or background launch may show the app much later: no start time then.
final class LaunchRecord {
  private let lock = NSLock()
  private var processStartTime: Double?

  func record(isPrewarmed: Bool, isInBackground: Bool, readProcessStartTime: () -> Double?) {
    guard !isPrewarmed, !isInBackground else { return }
    let startTime = readProcessStartTime()
    lock.withLock { processStartTime = startTime }
  }

  // Only the first JS run of the process reads it: a JS restart (RNRestart) does not start the process.
  func consumeProcessStartTime() -> Double? {
    lock.withLock {
      defer { processStartTime = nil }
      return processStartTime
    }
  }
}
