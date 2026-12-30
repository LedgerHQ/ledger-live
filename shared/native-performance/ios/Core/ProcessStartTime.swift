import Foundation

enum ProcessStartTime {
  static func read(pid: pid_t = getpid()) -> Double? {
    var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, pid]
    var info = kinfo_proc()
    var size = MemoryLayout<kinfo_proc>.stride
    guard sysctl(&mib, u_int(mib.count), &info, &size, nil, 0) == 0, size > 0 else { return nil }
    let startTime = info.kp_proc.p_un.__p_starttime
    return Double(Int64(startTime.tv_sec) * 1000 + Int64(startTime.tv_usec) / 1000)
  }
}
