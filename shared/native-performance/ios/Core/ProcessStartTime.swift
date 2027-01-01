import Foundation

enum ProcessStartTime {
  static func read(pid: pid_t = getpid()) -> Double? {
    var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, pid]
    var info = kinfo_proc()
    var size = MemoryLayout<kinfo_proc>.stride
    guard sysctl(&mib, u_int(mib.count), &info, &size, nil, 0) == 0, size > 0 else { return nil }
    return milliseconds(from: info.kp_proc.p_un.__p_starttime)
  }

  static func milliseconds(from time: timeval) -> Double {
    Double(Int64(time.tv_sec) * 1000 + Int64(time.tv_usec) / 1000)
  }
}
