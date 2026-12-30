import Foundation
import React
import UIKit

@objc(AppStartupModule)
public final class AppStartupModule: NSObject, RCTBridgeModule {
  public static func moduleName() -> String! { "AppStartupModule" }
  public static func requiresMainQueueSetup() -> Bool { false }

  private static let launchRecord = LaunchRecord()

  // Call first in didFinishLaunching, while the launch reason is still known.
  public static func recordLaunch(_ application: UIApplication) {
    launchRecord.record(
      isPrewarmed: ProcessInfo.processInfo.environment["ActivePrewarm"] == "1",
      isInBackground: application.applicationState == .background,
      readProcessStartTime: { ProcessStartTime.read() }
    )
  }

  @objc func getProcessStartTime() -> NSNumber? {
    AppStartupModule.launchRecord.consumeProcessStartTime().map { NSNumber(value: $0) }
  }
}
