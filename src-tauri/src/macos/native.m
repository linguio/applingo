#import <AppKit/AppKit.h>
#import <ApplicationServices/ApplicationServices.h>
#import <QuartzCore/QuartzCore.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import <Vision/Vision.h>
#import <Carbon/Carbon.h>

typedef struct {
    uint32_t idNumber, pid;
    int32_t x, y, width, height;
} WindowInfo;

extern bool al_input(int, uint8_t, uint64_t, bool, int, int);
extern void al_invalidated(void);
extern bool al_running(uint64_t);
extern void al_word(void *, const char *, double, double, double, double);

static NSPanel *panel;
static CFMachPortRef tap;
static AXObserverRef observer;
static AXUIElementRef focused;
static uint32_t watched;
static VNRecognizeTextRequest *recognition;

uint32_t al_permissions(void) {
    if (@available(macOS 10.15, *)) {
        return (CGPreflightScreenCaptureAccess() ? 1 : 0)
            | (AXIsProcessTrusted() ? 2 : 0) | (CGPreflightListenEventAccess() ? 4 : 0);
    }
    return 0;
}

static CGEventRef handleEvent(CGEventTapProxy proxy, CGEventType type, CGEventRef e, void *ctx) {
    if (type == kCGEventTapDisabledByTimeout || type == kCGEventTapDisabledByUserInput) {
        CGEventTapEnable(tap, true);
        al_invalidated();
        return e;
    }
    uint64_t ms = CGEventGetTimestamp(e) / 1000000;
    CGPoint p = CGEventGetLocation(e);
    int action = 0;
    uint8_t side = 0;
    bool chord = false;
    if (type == kCGEventScrollWheel) action = 5;
    else if (type == kCGEventLeftMouseDown || type == kCGEventRightMouseDown ||
             type == kCGEventOtherMouseDown || type == kCGEventLeftMouseDragged ||
             type == kCGEventRightMouseDragged || type == kCGEventOtherMouseDragged) action = 6;
    else if (type == kCGEventFlagsChanged || type == kCGEventKeyDown || type == kCGEventKeyUp) {
        int key = (int)CGEventGetIntegerValueField(e, kCGKeyboardEventKeycode);
        if (type == kCGEventFlagsChanged && (key == kVK_Option || key == kVK_RightOption)) {
            static uint8_t held;
            side = key == kVK_Option ? 1 : 2;
            CGEventFlags flags = CGEventGetFlags(e);
            chord = (flags & (kCGEventFlagMaskControl | kCGEventFlagMaskShift |
                              kCGEventFlagMaskCommand | kCGEventFlagMaskSecondaryFn)) != 0;
            bool down = (flags & kCGEventFlagMaskAlternate) && !(held & side);
            if (down) held |= side; else held &= ~side;
            action = down ? 1 : 2;
        } else if (key == kVK_Escape) action = type == kCGEventKeyDown ? 3 : 4;
        else if (type == kCGEventKeyDown && (key == kVK_PageUp || key == kVK_PageDown ||
                 key == kVK_Home || key == kVK_End || key == kVK_Space ||
                 (key >= kVK_LeftArrow && key <= kVK_UpArrow))) action = 5;
    }
    return al_input(action, side, ms, chord, p.x, p.y) ? NULL : e;
}

bool al_listen(void) {
    if ((al_permissions() & 6) != 6) return false;
    CGEventMask mask = CGEventMaskBit(kCGEventFlagsChanged) | CGEventMaskBit(kCGEventKeyDown)
        | CGEventMaskBit(kCGEventKeyUp) | CGEventMaskBit(kCGEventScrollWheel)
        | CGEventMaskBit(kCGEventLeftMouseDown) | CGEventMaskBit(kCGEventRightMouseDown)
        | CGEventMaskBit(kCGEventOtherMouseDown) | CGEventMaskBit(kCGEventLeftMouseDragged)
        | CGEventMaskBit(kCGEventRightMouseDragged) | CGEventMaskBit(kCGEventOtherMouseDragged);
    tap = CGEventTapCreate(kCGSessionEventTap, kCGHeadInsertEventTap, kCGEventTapOptionDefault,
                           mask, handleEvent, NULL);
    if (!tap) return false;
    CFRunLoopSourceRef source = CFMachPortCreateRunLoopSource(NULL, tap, 0);
    CFRunLoopAddSource(CFRunLoopGetMain(), source, kCFRunLoopCommonModes);
    CFRelease(source);
    CGEventTapEnable(tap, true);
    return CGEventTapIsEnabled(tap);
}

static void changed(AXObserverRef ref, AXUIElementRef element, CFStringRef name, void *ctx) {
    if (ref == observer) al_invalidated();
}

static void stopWatching(void) {
    if (observer) {
        CFRunLoopRemoveSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), kCFRunLoopCommonModes);
        CFRelease(observer);
        observer = NULL;
    }
    if (focused) { CFRelease(focused); focused = NULL; }
    watched = 0;
}

static id attribute(AXUIElementRef item, CFStringRef name) {
    CFTypeRef value = NULL;
    AXUIElementCopyAttributeValue(item, name, &value);
    return CFBridgingRelease(value);
}

// AX 不公开窗口编号。用同一 PID 的可见窗口元数据匹配焦点边界，按前后顺序选择。
bool al_focus(WindowInfo *out) {
    if (al_permissions() != 7) return false;
    pid_t pid = NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier;
    if (pid <= 0 || pid == NSProcessInfo.processInfo.processIdentifier) return false;
    __attribute__((objc_precise_lifetime)) id app = CFBridgingRelease(AXUIElementCreateApplication(pid));
    AXUIElementRef ax = (__bridge AXUIElementRef)app;
    AXUIElementSetMessagingTimeout(ax, 0.15);
    __attribute__((objc_precise_lifetime)) id window = attribute(ax, kAXFocusedWindowAttribute);
    if (!window) return false;
    AXUIElementRef win = (__bridge AXUIElementRef)window;
    if ([attribute(win, kAXMinimizedAttribute) boolValue]) return false;
    id pos = attribute(win, kAXPositionAttribute), size = attribute(win, kAXSizeAttribute);
    CGRect frame;
    if (!pos || !size || !AXValueGetValue((__bridge AXValueRef)pos, kAXValueCGPointType, &frame.origin)
        || !AXValueGetValue((__bridge AXValueRef)size, kAXValueCGSizeType, &frame.size)) return false;
    NSArray *windows = CFBridgingRelease(CGWindowListCopyWindowInfo(
        kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID));
    for (NSDictionary *item in windows) {
        if ([item[(__bridge NSString *)kCGWindowOwnerPID] intValue] != pid || [item[(__bridge NSString *)kCGWindowLayer] intValue] != 0) continue;
        CGRect b;
        if (!CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)item[(__bridge NSString *)kCGWindowBounds], &b)
            || CGRectIsEmpty(b) || fabs(b.origin.x-frame.origin.x)>1 || fabs(b.origin.y-frame.origin.y)>1
            || fabs(b.size.width-frame.size.width)>1 || fabs(b.size.height-frame.size.height)>1) continue;
        uint32_t number = [item[(__bridge NSString *)kCGWindowNumber] unsignedIntValue];
        if (watched != number) {
            stopWatching();
            if (AXObserverCreate(pid, changed, &observer) != kAXErrorSuccess) return false;
            focused = (AXUIElementRef)CFRetain(win);
            watched = number;
            AXObserverAddNotification(observer, ax, kAXFocusedWindowChangedNotification, NULL);
            AXObserverAddNotification(observer, win, kAXMovedNotification, NULL);
            AXObserverAddNotification(observer, win, kAXResizedNotification, NULL);
            AXObserverAddNotification(observer, win, kAXWindowMiniaturizedNotification, NULL);
            AXObserverAddNotification(observer, win, kAXUIElementDestroyedNotification, NULL);
            CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(observer), kCFRunLoopCommonModes);
        }
        *out = (WindowInfo){number, pid, b.origin.x, b.origin.y, b.size.width, b.size.height};
        return true;
    }
    return false;
}

// SCK 只包含一个外部窗口。完成回调持有自己的对象，不捕获 Rust 栈上的输出缓冲。
int al_recognize(uint64_t session, uint32_t number, uint32_t pid, void *out) {
    @autoreleasepool {
        if (@available(macOS 14.0, *)) {
            dispatch_semaphore_t done = dispatch_semaphore_create(0);
            __block SCWindow *target = nil;
            [SCShareableContent getShareableContentExcludingDesktopWindows:YES onScreenWindowsOnly:YES
                completionHandler:^(SCShareableContent *list, NSError *error) {
                    for (SCWindow *w in list.windows) {
                        if (w.windowID == number && w.owningApplication.processID == pid &&
                            pid != NSProcessInfo.processInfo.processIdentifier) { target = w; break; }
                    }
                    dispatch_semaphore_signal(done);
                }];
            if (dispatch_semaphore_wait(done, dispatch_time(DISPATCH_TIME_NOW, 3*NSEC_PER_SEC))
                || !target || !al_running(session)) return 2;
            SCContentFilter *filter = [[SCContentFilter alloc] initWithDesktopIndependentWindow:target];
            SCStreamConfiguration *config = [SCStreamConfiguration new];
            config.showsCursor = NO;
            config.ignoreShadowsSingleWindow = YES;
            config.width = round(filter.contentRect.size.width * filter.pointPixelScale);
            config.height = round(filter.contentRect.size.height * filter.pointPixelScale);
            NSObject *imageLock = [NSObject new];
            __block BOOL timedOut = NO;
            __block CGImageRef image = NULL;
            [SCScreenshotManager captureImageWithFilter:filter configuration:config
                completionHandler:^(CGImageRef result, NSError *error) {
                    @synchronized (imageLock) {
                        if (!timedOut && result && !error) image = CGImageRetain(result);
                    }
                    dispatch_semaphore_signal(done);
                }];
            if (dispatch_semaphore_wait(done, dispatch_time(DISPATCH_TIME_NOW, 4*NSEC_PER_SEC))) {
                // 超时可能发生在回调保留图像之后、发送信号之前。
                @synchronized (imageLock) {
                    timedOut = YES;
                    if (image) CGImageRelease(image);
                }
                return 2;
            }
            if (!image) return 2;
            if (!al_running(session)) {
                CGImageRelease(image);
                return 2;
            }
            VNRecognizeTextRequest *request = [VNRecognizeTextRequest new];
            request.recognitionLevel = VNRequestTextRecognitionLevelAccurate;
            request.usesLanguageCorrection = NO;
            VNImageRequestHandler *handler = [[VNImageRequestHandler alloc]
                initWithCGImage:image options:@{}];
            CGImageRelease(image);
            @synchronized (VNRecognizeTextRequest.class) {
                if (!al_running(session)) return 3;
                recognition = request;
            }
            BOOL success = [handler performRequests:@[request] error:NULL];
            @synchronized (VNRecognizeTextRequest.class) {
                if (recognition == request) recognition = nil;
            }
            if (!success || !al_running(session)) return 3;
            for (VNRecognizedTextObservation *v in request.results) {
                NSString *text = [v topCandidates:1].firstObject.string;
                CGRect r = v.boundingBox;
                if (text.length) al_word(out, text.UTF8String, r.origin.x, r.origin.y, r.size.width, r.size.height);
            }
            return 0;
        }
        return 1;
    }
}

bool al_setup(void) {
    panel = [[NSPanel alloc] initWithContentRect:NSMakeRect(0,0,1,1)
        styleMask:NSWindowStyleMaskBorderless | NSWindowStyleMaskNonactivatingPanel
        backing:NSBackingStoreBuffered defer:NO];
    panel.opaque = NO;
    panel.backgroundColor = NSColor.clearColor;
    panel.ignoresMouseEvents = YES;
    panel.hasShadow = NO;
    panel.hidesOnDeactivate = NO;
    panel.level = NSFloatingWindowLevel;
    panel.collectionBehavior = NSWindowCollectionBehaviorCanJoinAllSpaces |
        NSWindowCollectionBehaviorFullScreenAuxiliary | NSWindowCollectionBehaviorIgnoresCycle;
    panel.contentView.wantsLayer = YES;
    NSNotificationCenter *center = NSWorkspace.sharedWorkspace.notificationCenter;
    for (NSString *name in @[NSWorkspaceDidActivateApplicationNotification, NSWorkspaceActiveSpaceDidChangeNotification]) {
        [center addObserverForName:name object:nil queue:NSOperationQueue.mainQueue
            usingBlock:^(NSNotification *note){ al_invalidated(); }];
    }
    return panel != nil;
}

void al_hide(void) {
    [panel orderOut:nil];
    panel.contentView.layer.sublayers = nil;
    stopWatching();
    VNRecognizeTextRequest *pending;
    @synchronized (VNRecognizeTextRequest.class) {
        pending = recognition;
        recognition = nil;
    }
    [pending cancel];
}

// AppKit 和 Core Animation 使用左下原点，面板位置以主屏左上角为基准。
static CGRect localRect(NSDictionary *rect, CGSize size) {
    double h = [rect[@"h"] doubleValue];
    return CGRectMake([rect[@"x"] doubleValue]*size.width,
        (1 - [rect[@"y"] doubleValue] - h)*size.height,
        [rect[@"w"] doubleValue]*size.width, h*size.height);
}

static CATextLayer *badge(NSString *text, CGRect r, CGFloat font) {
    CATextLayer *layer = [CATextLayer layer];
    layer.frame = r;
    layer.string = text;
    layer.fontSize = font;
    layer.contentsScale = panel.backingScaleFactor;
    layer.alignmentMode = kCAAlignmentCenter;
    layer.truncationMode = kCATruncationEnd;
    layer.foregroundColor = NSColor.whiteColor.CGColor;
    layer.backgroundColor = [NSColor colorWithRed:0.05 green:0.15 blue:0.22 alpha:0.88].CGColor;
    layer.cornerRadius = 4;
    layer.masksToBounds = YES;
    return layer;
}

static NSColor *spectrumColor(unsigned rgb) {
    return [NSColor colorWithSRGBRed:((rgb >> 16) & 255) / 255.0
                              green:((rgb >> 8) & 255) / 255.0
                               blue:(rgb & 255) / 255.0 alpha:1];
}

// 细边和内辉光共享一个旋转色盘，遮罩始终贴合窗口。
static CALayer *spectrum(CALayer *root) {
    CALayer *edge = [CALayer layer];
    edge.name = @"spectrum";
    edge.frame = root.bounds;
    edge.cornerRadius = 8;
    edge.masksToBounds = YES;
    CGSize size = edge.bounds.size;
    CGFloat diameter = hypot(size.width, size.height);
    CAGradientLayer *gradient = [CAGradientLayer layer];
    gradient.bounds = CGRectMake(0, 0, diameter, diameter);
    gradient.position = CGPointMake(size.width / 2, size.height / 2);
    gradient.type = kCAGradientLayerConic;
    gradient.startPoint = CGPointMake(0.5,0.5);
    gradient.endPoint = CGPointMake(0.5,1);
    NSColor *blue = spectrumColor(0x4285F4);
    gradient.colors = @[(__bridge id)blue.CGColor,
        (__bridge id)spectrumColor(0x34A853).CGColor,
        (__bridge id)spectrumColor(0xFBBC05).CGColor,
        (__bridge id)spectrumColor(0xEA4335).CGColor,
        (__bridge id)blue.CGColor];
    [edge addSublayer:gradient];

    CALayer *mask = [CALayer layer];
    mask.frame = edge.bounds;
    edge.mask = mask;
    if (!NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion) {
        CALayer *glow = [CALayer layer];
        glow.frame = edge.bounds;
        glow.opacity = 0.38;
        [mask addSublayer:glow];
        for (int i = 0; i < 4; i++) {
            CAGradientLayer *band = [CAGradientLayer layer];
            BOOL horizontal = i < 2;
            band.frame = horizontal
                ? CGRectMake(0, i == 0 ? 0 : size.height - 16, size.width, 16)
                : CGRectMake(i == 2 ? 0 : size.width - 16, 0, 16, size.height);
            CGFloat start = i % 2;
            band.startPoint = horizontal ? CGPointMake(0.5, start) : CGPointMake(start, 0.5);
            band.endPoint = horizontal ? CGPointMake(0.5, 1-start) : CGPointMake(1-start, 0.5);
            band.colors = @[(__bridge id)NSColor.whiteColor.CGColor,
                (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:0.4].CGColor,
                (__bridge id)NSColor.clearColor.CGColor];
            band.locations = @[@(3.0/16), @(7.0/16), @1];
            [glow addSublayer:band];
        }
        CABasicAnimation *wave = [CABasicAnimation animationWithKeyPath:@"transform.rotation.z"];
        wave.fromValue = @0;
        wave.toValue = @(-2 * M_PI);
        wave.duration = 2.2;
        wave.repeatCount = HUGE_VALF;
        [gradient addAnimation:wave forKey:@"sweep"];
    }
    CAShapeLayer *stroke = [CAShapeLayer layer];
    stroke.frame = edge.bounds;
    stroke.contentsScale = panel.backingScaleFactor;
    CGPathRef path = CGPathCreateWithRoundedRect(CGRectInset(edge.bounds,1.5,1.5),6.5,6.5,NULL);
    stroke.path = path;
    CGPathRelease(path);
    stroke.fillColor = nil;
    stroke.strokeColor = NSColor.whiteColor.CGColor;
    stroke.lineWidth = 3;
    [mask addSublayer:stroke];
    [root addSublayer:edge];
    return edge;
}

static void settleSpectrum(CALayer *edge) {
    CALayer *gradient = edge.sublayers.firstObject;
    if (![gradient animationForKey:@"sweep"]) {
        edge.opacity = 0.72;
        return;
    }
    if (gradient.speed == 0.5) return;
    // 保留当前局部时间，切到半速时不跳回起点。
    CFTimeInterval now = [edge convertTime:CACurrentMediaTime() fromLayer:nil];
    gradient.timeOffset = [gradient convertTime:now fromLayer:edge];
    gradient.beginTime = now;
    gradient.speed = 0.5;
    CALayer *glow = edge.mask.sublayers.firstObject;
    CABasicAnimation *dim = [CABasicAnimation animationWithKeyPath:@"opacity"];
    dim.duration = 0.32;
    dim.timingFunction = [CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionEaseOut];
    dim.fromValue = @(edge.opacity);
    edge.opacity = 0.72;
    dim.toValue = @(edge.opacity);
    [edge addAnimation:dim forKey:@"dim"];
    dim.fromValue = @(glow.opacity);
    glow.opacity = 0.24;
    dim.toValue = @(glow.opacity);
    [glow addAnimation:dim forKey:@"dim"];
}

void al_present(const WindowInfo *info, const uint8_t *bytes, size_t len) {
    NSData *data = [NSData dataWithBytes:bytes length:len];
    NSDictionary *frame = [NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];
    NSRect screen = NSScreen.screens.firstObject.frame;
    NSRect bounds = info->idNumber ?
        NSMakeRect(info->x, NSMaxY(screen)-info->y-info->height, info->width, info->height) :
        NSMakeRect(NSMidX(screen)-300, NSMaxY(screen)-150, 600, 100);
    [panel setFrame:bounds display:NO];
    CALayer *root = panel.contentView.layer;
    [CATransaction begin];
    [CATransaction setDisableActions:YES];
    BOOL active = [frame[@"phase"] isEqual:@"Active"];
    CALayer *edge = nil;
    for (CALayer *old in [root.sublayers copy]) {
        if (active && !edge && [old.name isEqualToString:@"spectrum"]) edge = old;
        else [old removeFromSuperlayer];
    }
    if (!edge && (active || [frame[@"phase"] isEqual:@"Scanning"])) edge = spectrum(root);
    if (active) settleSpectrum(edge);
    int index = 0;
    for (NSDictionary *label in frame[@"labels"]) {
        CGRect source = localRect(label[@"source"],bounds.size);
        CALayer *line = [CALayer layer];
        line.frame = CGRectMake(source.origin.x,source.origin.y,source.size.width,1);
        line.backgroundColor = NSColor.systemTealColor.CGColor;
        [root addSublayer:line];
        CATextLayer *text = badge(label[@"text"], localRect(label[@"label"],bounds.size), 11);
        CABasicAnimation *fade = [CABasicAnimation animationWithKeyPath:@"opacity"];
        fade.fromValue = @0;
        fade.toValue = @1;
        fade.beginTime = CACurrentMediaTime()+0.1+0.016*(index++%8);
        fade.duration = 0.2;
        fade.fillMode = kCAFillModeBackwards;
        [text addAnimation:fade forKey:@"reveal"];
        [root addSublayer:text];
    }
    if ([frame[@"toast"] isKindOfClass:NSString.class]) {
        CGFloat width = MIN(380,bounds.size.width);
        [root addSublayer:badge(frame[@"toast"],CGRectMake((bounds.size.width-width)/2,
            MAX(0,bounds.size.height-58),width,24),13)];
    }
    [CATransaction commit];
    [panel orderFrontRegardless];
}
