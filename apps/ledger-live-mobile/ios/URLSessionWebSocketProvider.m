#import "URLSessionWebSocketProvider.h"

#import <React/RCTWebSocketModule.h>
#import <SocketRocket/SRWebSocket.h>

@interface URLSessionWebSocket : SRWebSocket <NSURLSessionWebSocketDelegate>
@end

@implementation URLSessionWebSocket {
  NSURLRequest *_request;
  NSURLSessionWebSocketTask *_task;
  NSString *_negotiatedProtocol;
  SRReadyState _state;
  BOOL _closeRequested;
  NSInteger _requestedCloseCode;
  NSString *_requestedCloseReason;
}

- (instancetype)initWithURLRequest:(NSURLRequest *)request
{
  if (self = [super initWithURLRequest:request]) {
    _request = [request copy];
    _state = SR_CONNECTING;
  }
  return self;
}

- (SRReadyState)readyState
{
  return _state;
}

- (NSString *)protocol
{
  return _negotiatedProtocol;
}

- (void)open
{
  NSURLSessionConfiguration *configuration = NSURLSessionConfiguration.defaultSessionConfiguration;
  BOOL reactNativeSetsCookieHeader = YES;
  configuration.HTTPShouldSetCookies = !reactNativeSetsCookieHeader;
  configuration.HTTPCookieStorage = nil;

  NSURLSession *session = [NSURLSession sessionWithConfiguration:configuration delegate:self delegateQueue:nil];
  _task = [session webSocketTaskWithRequest:_request];
  _task.maximumMessageSize = NSIntegerMax;
  [_task resume];
  [session finishTasksAndInvalidate];
}

- (void)closeWithCode:(NSInteger)code reason:(NSString *)reason
{
  if (_state == SR_CLOSING || _state == SR_CLOSED) {
    return;
  }
  _state = SR_CLOSING;
  _closeRequested = YES;
  _requestedCloseCode = code;
  _requestedCloseReason = reason;
  [_task cancelWithCloseCode:code reason:[reason dataUsingEncoding:NSUTF8StringEncoding]];
}

- (BOOL)sendString:(NSString *)string error:(NSError **)error
{
  return [self sendMessage:[[NSURLSessionWebSocketMessage alloc] initWithString:string] error:error];
}

- (BOOL)sendData:(NSData *)data error:(NSError **)error
{
  return [self sendMessage:[[NSURLSessionWebSocketMessage alloc] initWithData:data ?: [NSData data]] error:error];
}

- (BOOL)sendDataNoCopy:(NSData *)data error:(NSError **)error
{
  return [self sendData:data error:error];
}

- (BOOL)sendPing:(NSData *)data error:(NSError **)error
{
  if (![self isOpenOrError:error]) {
    return NO;
  }
  [_task sendPingWithPongReceiveHandler:^(NSError *pongError){
  }];
  return YES;
}

- (BOOL)sendMessage:(NSURLSessionWebSocketMessage *)message error:(NSError **)error
{
  if (![self isOpenOrError:error]) {
    return NO;
  }
  [_task sendMessage:message
      completionHandler:^(NSError *sendError){
      }];
  return YES;
}

- (BOOL)isOpenOrError:(NSError **)error
{
  if (_state == SR_OPEN) {
    return YES;
  }
  if (error) {
    *error = [NSError errorWithDomain:SRWebSocketErrorDomain
                                 code:2134
                             userInfo:@{NSLocalizedDescriptionKey : @"Invalid State: the WebSocket is not open."}];
  }
  return NO;
}

- (void)onDelegateQueue:(dispatch_block_t)block
{
  dispatch_async(self.delegateDispatchQueue ?: dispatch_get_main_queue(), block);
}

- (void)receiveNextMessage
{
  [_task receiveMessageWithCompletionHandler:^(NSURLSessionWebSocketMessage *message, NSError *error) {
    if (message == nil) {
      return;
    }
    id payload = message.type == NSURLSessionWebSocketMessageTypeString ? message.string : message.data;
    [self onDelegateQueue:^{
      if (self->_state != SR_OPEN) {
        return;
      }
      id<SRWebSocketDelegate> delegate = self.delegate;
      if ([delegate respondsToSelector:@selector(webSocket:didReceiveMessage:)]) {
        [delegate webSocket:self didReceiveMessage:payload];
      }
    }];
    [self receiveNextMessage];
  }];
}

- (void)finishWithCode:(NSInteger)code reason:(NSString *)reason wasClean:(BOOL)wasClean
{
  if (_state == SR_CLOSED) {
    return;
  }
  _state = SR_CLOSED;
  id<SRWebSocketDelegate> delegate = self.delegate;
  if ([delegate respondsToSelector:@selector(webSocket:didCloseWithCode:reason:wasClean:)]) {
    [delegate webSocket:self didCloseWithCode:code reason:reason wasClean:wasClean];
  }
}

- (void)failWithError:(NSError *)error
{
  if (_state == SR_CLOSED) {
    return;
  }
  _state = SR_CLOSED;
  id<SRWebSocketDelegate> delegate = self.delegate;
  if ([delegate respondsToSelector:@selector(webSocket:didFailWithError:)]) {
    [delegate webSocket:self didFailWithError:error];
  }
}

#pragma mark - NSURLSessionWebSocketDelegate

- (void)URLSession:(NSURLSession *)session
          webSocketTask:(NSURLSessionWebSocketTask *)webSocketTask
    didOpenWithProtocol:(NSString *)protocol
{
  [self onDelegateQueue:^{
    if (self->_state != SR_CONNECTING) {
      return;
    }
    self->_negotiatedProtocol = protocol ?: @"";
    self->_state = SR_OPEN;
    id<SRWebSocketDelegate> delegate = self.delegate;
    if ([delegate respondsToSelector:@selector(webSocketDidOpen:)]) {
      [delegate webSocketDidOpen:self];
    }
  }];
  [self receiveNextMessage];
}

- (void)URLSession:(NSURLSession *)session
       webSocketTask:(NSURLSessionWebSocketTask *)webSocketTask
    didCloseWithCode:(NSURLSessionWebSocketCloseCode)closeCode
              reason:(NSData *)reason
{
  NSString *reasonText = reason ? [[NSString alloc] initWithData:reason encoding:NSUTF8StringEncoding] : nil;
  [self onDelegateQueue:^{
    [self finishWithCode:closeCode reason:reasonText wasClean:YES];
  }];
}

- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task didCompleteWithError:(NSError *)error
{
  [self onDelegateQueue:^{
    BOOL cancelledByClose = [error.domain isEqualToString:NSURLErrorDomain] && error.code == NSURLErrorCancelled;
    if (self->_closeRequested) {
      [self finishWithCode:self->_requestedCloseCode
                    reason:self->_requestedCloseReason
                  wasClean:error == nil || cancelledByClose];
    } else if (error) {
      [self failWithError:error];
    } else {
      [self finishWithCode:self->_task.closeCode reason:nil wasClean:YES];
    }
  }];
}

@end

@implementation URLSessionWebSocketProvider

+ (void)install
{
  RCTSetCustomSRWebSocketProvider(^SRWebSocket *(NSURLRequest *request) {
    BOOL isSecure = [request.URL.scheme.lowercaseString isEqualToString:@"wss"];
    return isSecure ? [[URLSessionWebSocket alloc] initWithURLRequest:request] : nil;
  });
}

@end
