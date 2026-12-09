//
//  BackupExcludedDirectoryModule.m
//  ledgerlivemobile
//
//  Copyright © 2026 Ledger SAS. All rights reserved.
//

#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(BackupExcludedDirectoryModule, NSObject)

RCT_EXTERN_METHOD(prepare:(NSString *)name
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

RCT_EXTERN_METHOD(clear:(NSString *)name
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
