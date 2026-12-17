#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(WidgetsModule, NSObject)

RCT_EXTERN_METHOD(updateSettings:(BOOL)enabled
                  ticker:(NSString *)ticker
                  countervalueId:(NSString *)countervalueId
                  isCrypto:(BOOL)isCrypto
                  fractionDigits:(NSInteger)fractionDigits
                  locale:(NSString *)locale)

RCT_EXTERN_METHOD(updateBalance:(NSString *)snapshot)

RCT_EXTERN_METHOD(syncInstalledWidgets:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)

@end
