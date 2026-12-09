//
//  BackupExcludedDirectoryModule.swift
//  ledgerlivemobile
//
//  Copyright © 2026 Ledger SAS. All rights reserved.
//

import Foundation
import React

@objc(BackupExcludedDirectoryModule)
final class BackupExcludedDirectoryModule: NSObject, RCTBridgeModule {
  static func moduleName() -> String! { "BackupExcludedDirectoryModule" }
  static func requiresMainQueueSetup() -> Bool { false }

  @objc func prepare(
    _ name: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    settle(resolve, reject) { try Self.directory(named: name, emptied: false) }
  }

  @objc func clear(
    _ name: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    settle(resolve, reject) { try Self.directory(named: name, emptied: true) }
  }

  private func settle(
    _ resolve: RCTPromiseResolveBlock,
    _ reject: RCTPromiseRejectBlock,
    _ directory: () throws -> URL
  ) {
    do {
      resolve(try directory().path)
    } catch {
      reject("E_BACKUP_EXCLUDED_DIRECTORY", error.localizedDescription, error)
    }
  }

  private static func directory(named name: String, emptied: Bool) throws -> URL {
    guard !name.isEmpty, !name.contains("/"), name != ".", name != ".." else {
      throw CocoaError(.fileWriteInvalidFileName)
    }
    let fileManager = FileManager.default
    var url = try fileManager
      .url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
      .appendingPathComponent(name, isDirectory: true)
    if emptied && fileManager.fileExists(atPath: url.path) {
      try fileManager.removeItem(at: url)
    }
    try fileManager.createDirectory(at: url, withIntermediateDirectories: true)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try url.setResourceValues(values)
    return url
  }
}
