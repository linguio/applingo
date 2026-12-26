#import <AppKit/AppKit.h>
#import <ApplicationServices/ApplicationServices.h>
#import <CoreText/CoreText.h>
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
extern void al_pixels(void *, uint64_t, const uint8_t *, size_t);

static NSPanel *panel;
static CGFontRef noticeFont;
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

// 仅用户主动打开设置时请求，每项权限在本次运行中最多提示一次。
void al_request_permission(uint32_t permission) {
    if (![NSThread isMainThread]) {
        dispatch_sync(dispatch_get_main_queue(), ^{
            al_request_permission(permission);
        });
        return;
    }
    if (@available(macOS 10.15, *)) {
        static uint32_t requested;
        if ((requested & permission) || (al_permissions() & permission)) return;
        requested |= permission;
        switch (permission) {
            case 1:
                CGRequestScreenCaptureAccess();
                break;
            case 2:
                AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)@{
                    (__bridge id)kAXTrustedCheckOptionPrompt: @YES
                });
                break;
            case 4:
                CGRequestListenEventAccess();
                break;
        }
    }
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
    if (tap) {
        if (CFMachPortIsValid(tap)) {
            if (CGEventTapIsEnabled(tap)) return true;
            CGEventTapEnable(tap, true);
            if (CGEventTapIsEnabled(tap)) return true;
            CFMachPortInvalidate(tap);
        }
        CFRelease(tap);
        tap = NULL;
    }
    CGEventMask mask = CGEventMaskBit(kCGEventFlagsChanged) | CGEventMaskBit(kCGEventKeyDown)
        | CGEventMaskBit(kCGEventKeyUp) | CGEventMaskBit(kCGEventScrollWheel)
        | CGEventMaskBit(kCGEventLeftMouseDown) | CGEventMaskBit(kCGEventRightMouseDown)
        | CGEventMaskBit(kCGEventOtherMouseDown) | CGEventMaskBit(kCGEventLeftMouseDragged)
        | CGEventMaskBit(kCGEventRightMouseDragged) | CGEventMaskBit(kCGEventOtherMouseDragged);
    tap = CGEventTapCreate(kCGSessionEventTap, kCGHeadInsertEventTap, kCGEventTapOptionDefault,
                           mask, handleEvent, NULL);
    if (!tap) return false;
    CFRunLoopSourceRef source = CFMachPortCreateRunLoopSource(NULL, tap, 0);
    if (!source) {
        CFMachPortInvalidate(tap);
        CFRelease(tap);
        tap = NULL;
        return false;
    }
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

// 从同一张 SCK 图像生成小型 sRGB 网格，统一色域、像素格式和行距。
static void sampleImage(CGImageRef image, uint64_t session, void *out) {
    const size_t side = 256;
    CGColorSpaceRef space = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
    if (!space) return;
    CGContextRef ctx = CGBitmapContextCreate(NULL, side, side, 8, side * 4, space,
        kCGBitmapByteOrder32Little | kCGImageAlphaPremultipliedFirst);
    CGColorSpaceRelease(space);
    if (!ctx) return;
    CGContextSetBlendMode(ctx, kCGBlendModeCopy);
    CGContextDrawImage(ctx, CGRectMake(0, 0, side, side), image);
    const uint8_t *pixels = CGBitmapContextGetData(ctx);
    if (pixels) al_pixels(out, session, pixels, side);
    CGContextRelease(ctx);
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
            sampleImage(image, session, out);
            VNRecognizeTextRequest *request = [VNRecognizeTextRequest new];
            request.recognitionLevel = VNRequestTextRecognitionLevelFast;
            request.recognitionLanguages = @[@"en-US"];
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

static void updateMotion(void);
static void stopSpectrum(void);

bool al_setup(const uint8_t *fontBytes, size_t fontLen) {
    if (fontBytes && fontLen > 0) {
        CFDataRef data = CFDataCreate(kCFAllocatorDefault, fontBytes, (CFIndex)fontLen);
        if (data) {
            CGDataProviderRef provider = CGDataProviderCreateWithCFData(data);
            CFRelease(data);
            if (provider) {
                noticeFont = CGFontCreateWithDataProvider(provider);
                CGDataProviderRelease(provider);
            }
        }
    }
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
    [center addObserverForName:NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification
        object:nil queue:NSOperationQueue.mainQueue usingBlock:^(NSNotification *note) {
            [CATransaction begin];
            [CATransaction setDisableActions:YES];
            updateMotion();
            [CATransaction commit];
        }];
    return panel != nil;
}

void al_hide(void) {
    [panel orderOut:nil];
    stopSpectrum();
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

typedef struct {
    uint32_t energy[4];
    uint32_t box_stroke;
    double box_stroke_alpha;
    uint32_t box_fill;
    double box_fill_alpha;
    uint32_t notice_bg;
    double notice_bg_alpha;
    uint32_t notice_fg;
    uint32_t notice_border;
    double border_radius;
    double stroke_width;
    double glow_width;
    double reduced_opacity;
    double settle_duration;
    double gradient_stops[6];
    double glow_falloff_px[3];
    double glow_falloff_alpha[4];
    double box_corner_radius;
    double box_stroke_width;
    double box_reveal_delay_sec;
    double box_reveal_wave_sec;
    double box_reveal_duration_sec;
    double notice_corner_radius;
    double scanline_duration_sec;
    double scanline_fade_out_sec;
    double scanline_ease[4];
    double scanline_height;
    double scanline_glow_height;
    double scanline_opacity;
    double scanline_glow_opacity;
} OverlayTokens;

typedef struct { double turns, level, glow, speed; } Motion;
extern OverlayTokens al_overlay_tokens(bool dark);
extern Motion al_motion(double activeSeconds);

static NSColor *srgb(uint32_t rgb) {
    return [NSColor colorWithSRGBRed:((rgb >> 16) & 255) / 255.0
                              green:((rgb >> 8) & 255) / 255.0
                               blue:(rgb & 255) / 255.0 alpha:1];
}

static CATextLayer *badge(NSString *text, CGRect r, CGFloat font, OverlayTokens t) {
    CATextLayer *layer = [CATextLayer layer];
    layer.frame = r;
    layer.string = text;
    if (noticeFont) {
        CTFontRef ctFont = CTFontCreateWithGraphicsFont(noticeFont, font, NULL, NULL);
        if (ctFont) {
            layer.font = ctFont;
            CFRelease(ctFont);
        }
    }
    layer.fontSize = font;
    layer.contentsScale = panel.backingScaleFactor;
    layer.alignmentMode = kCAAlignmentCenter;
    layer.truncationMode = kCATruncationEnd;
    layer.foregroundColor = srgb(t.notice_fg).CGColor;
    layer.backgroundColor = [srgb(t.notice_bg) colorWithAlphaComponent:t.notice_bg_alpha].CGColor;
    layer.borderColor = srgb(t.notice_border).CGColor;
    layer.borderWidth = 1;
    layer.cornerRadius = t.notice_corner_radius;
    layer.masksToBounds = YES;
    return layer;
}

static CALayer *highlightBox(CGRect r, CGSize bounds, OverlayTokens t) {
    CGRect frame = CGRectIntersection(CGRectInset(r, -2, -1),
        CGRectMake(0, 0, bounds.width, bounds.height));
    CALayer *layer = [CALayer layer];
    layer.frame = frame;
    layer.cornerRadius = t.box_corner_radius;
    layer.borderWidth = t.box_stroke_width;
    layer.borderColor = [srgb(t.box_stroke) colorWithAlphaComponent:t.box_stroke_alpha].CGColor;
    layer.backgroundColor = [srgb(t.box_fill) colorWithAlphaComponent:t.box_fill_alpha].CGColor;
    return layer;
}

static CALayer *edge;
static CALayer *scanlineClip;
static CFTimeInterval scanStart, settleStart;

static void stopScanline(void) {
    [scanlineClip.sublayers.firstObject removeAllAnimations];
    [scanlineClip removeAllAnimations];
    [scanlineClip removeFromSuperlayer];
    scanlineClip = nil;
}

static CAMediaTimingFunction *scanlineTiming(OverlayTokens t) {
    return [CAMediaTimingFunction functionWithControlPoints:
        t.scanline_ease[0] :t.scanline_ease[1] :t.scanline_ease[2] :t.scanline_ease[3]];
}

static void fadeScanline(OverlayTokens t) {
    CALayer *clip = scanlineClip;
    CALayer *beam = clip.sublayers.firstObject;
    if (!beam || clip.hidden || NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion) {
        stopScanline();
        return;
    }
    // Freeze the visible position before removing the sweep, whose model position is at the top.
    CALayer *visible = beam.presentationLayer;
    if (visible) beam.position = visible.position;
    [beam removeAnimationForKey:@"sweep"];

    [CATransaction begin];
    [CATransaction setDisableActions:YES];
    [CATransaction setCompletionBlock:^{
        if (scanlineClip == clip) stopScanline();
    }];
    CABasicAnimation *fade = [CABasicAnimation animationWithKeyPath:@"opacity"];
    fade.fromValue = @(clip.opacity);
    fade.toValue = @0;
    fade.duration = t.scanline_fade_out_sec;
    fade.timingFunction = scanlineTiming(t);
    clip.opacity = 0;
    [clip addAnimation:fade forKey:@"fadeOut"];
    [CATransaction commit];
}

static void stopSpectrum(void) {
    stopScanline();
    [edge.sublayers.firstObject removeAllAnimations];
    for (CALayer *part in edge.mask.sublayers) [part removeAllAnimations];
    [edge removeAllAnimations];
    [edge removeFromSuperlayer];
    edge = nil;
    scanStart = settleStart = 0;
}

// Keep the sweep independent of the rotating edge mask and recolor it in place on tone updates.
static void scanline(CALayer *root, OverlayTokens t) {
    CAGradientLayer *beam = (CAGradientLayer *)scanlineClip.sublayers.firstObject;
    if (!beam) {
        scanlineClip = [CALayer layer];
        scanlineClip.frame = root.bounds;
        scanlineClip.cornerRadius = t.border_radius;
        scanlineClip.masksToBounds = YES;
        [root addSublayer:scanlineClip];

        CGSize size = scanlineClip.bounds.size;
        beam = [CAGradientLayer layer];
        beam.bounds = CGRectMake(0, 0, size.width, t.scanline_glow_height);
        beam.position = CGPointMake(size.width / 2, size.height - t.scanline_height / 2);
        beam.startPoint = CGPointMake(0, 0.5);
        beam.endPoint = CGPointMake(1, 0.5);
        beam.opacity = t.scanline_opacity;
        [scanlineClip addSublayer:beam];

        CAGradientLayer *mask = [CAGradientLayer layer];
        mask.frame = beam.bounds;
        id clear = (__bridge id)NSColor.clearColor.CGColor;
        id glow = (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:t.scanline_glow_opacity].CGColor;
        mask.colors = @[clear, glow, clear];
        CALayer *core = [CALayer layer];
        core.frame = CGRectMake(0, (t.scanline_glow_height - t.scanline_height) / 2,
                                size.width, t.scanline_height);
        core.backgroundColor = NSColor.whiteColor.CGColor;
        [mask addSublayer:core];
        beam.mask = mask;
    }
    NSColor *left = srgb(t.energy[1]);
    NSColor *right = srgb(t.energy[2]);
    beam.colors = @[
        (__bridge id)[left colorWithAlphaComponent:0].CGColor, (__bridge id)left.CGColor,
        (__bridge id)right.CGColor, (__bridge id)[right colorWithAlphaComponent:0].CGColor
    ];
}

static NSArray *aurora(OverlayTokens t) {
    uint32_t stops[6] = {
        t.energy[0], t.energy[1], t.energy[0], t.energy[2], t.energy[3], t.energy[0]
    };
    NSMutableArray *colors = [NSMutableArray arrayWithCapacity:6];
    for (int i = 0; i < 6; i++) {
        [colors addObject:(__bridge id)srgb(stops[i]).CGColor];
    }
    return colors;
}

// Crisp outline and soft inner glow share one rotating conic spectrum aligned to real window bounds.
static void spectrum(CALayer *root, OverlayTokens t) {
    edge = [CALayer layer];
    scanStart = CACurrentMediaTime();
    edge.frame = root.bounds;
    edge.cornerRadius = t.border_radius;
    edge.masksToBounds = YES;
    CGSize size = edge.bounds.size;
    CGFloat diameter = hypot(size.width, size.height);
    CAGradientLayer *gradient = [CAGradientLayer layer];
    gradient.bounds = CGRectMake(0, 0, diameter, diameter);
    gradient.position = CGPointMake(size.width / 2, size.height / 2);
    gradient.type = kCAGradientLayerConic;
    gradient.startPoint = CGPointMake(0.5, 0.5);
    gradient.endPoint = CGPointMake(0.5, 1);
    gradient.locations = @[
        @(t.gradient_stops[0]), @(t.gradient_stops[1]), @(t.gradient_stops[2]),
        @(t.gradient_stops[3]), @(t.gradient_stops[4]), @(t.gradient_stops[5])
    ];
    [edge addSublayer:gradient];

    CALayer *mask = [CALayer layer];
    mask.frame = edge.bounds;
    edge.mask = mask;
    CALayer *glow = [CALayer layer];
    glow.frame = edge.bounds;
    [mask addSublayer:glow];
    CGFloat glowW = t.glow_width;
    NSArray *glowColors = @[
        (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:t.glow_falloff_alpha[0]].CGColor,
        (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:t.glow_falloff_alpha[1]].CGColor,
        (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:t.glow_falloff_alpha[2]].CGColor,
        (__bridge id)[NSColor.whiteColor colorWithAlphaComponent:t.glow_falloff_alpha[3]].CGColor
    ];
    NSArray *glowLocs = @[
        @(t.glow_falloff_px[0] / glowW),
        @(t.glow_falloff_px[1] / glowW),
        @(t.glow_falloff_px[2] / glowW),
        @1
    ];
    for (int i = 0; i < 4; i++) {
        CAGradientLayer *band = [CAGradientLayer layer];
        BOOL horizontal = i < 2;
        band.frame = horizontal
            ? CGRectMake(0, i == 0 ? 0 : size.height - glowW, size.width, glowW)
            : CGRectMake(i == 2 ? 0 : size.width - glowW, 0, glowW, size.height);
        CGFloat start = i % 2;
        band.startPoint = horizontal ? CGPointMake(0.5, start) : CGPointMake(start, 0.5);
        band.endPoint = horizontal ? CGPointMake(0.5, 1 - start) : CGPointMake(1 - start, 0.5);
        band.colors = glowColors;
        band.locations = glowLocs;
        [glow addSublayer:band];
    }
    CAShapeLayer *stroke = [CAShapeLayer layer];
    stroke.frame = edge.bounds;
    stroke.contentsScale = panel.backingScaleFactor;
    CGFloat inset = t.stroke_width / 2.0;
    CGFloat radius = MAX(0, t.border_radius - inset);
    CGPathRef path = CGPathCreateWithRoundedRect(CGRectInset(edge.bounds, inset, inset), radius, radius, NULL);
    stroke.path = path;
    CGPathRelease(path);
    stroke.fillColor = nil;
    stroke.strokeColor = NSColor.whiteColor.CGColor;
    stroke.lineWidth = t.stroke_width;
    [mask addSublayer:stroke];
    [root addSublayer:edge];
}

// Single continuous timeline: joins scan angle seamlessly on settle, dims stroke and glow smoothly without pulsing.
static void updateMotion(void) {
    if (!edge) return;
    OverlayTokens tokens = al_overlay_tokens(false);
    BOOL reduce = NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion;
    CALayer *gradient = edge.sublayers.firstObject;
    CALayer *glow = edge.mask.sublayers[0];
    CALayer *stroke = edge.mask.sublayers[1];
    [gradient removeAllAnimations];
    [glow removeAllAnimations];
    [stroke removeAllAnimations];
    [edge removeAllAnimations];
    CALayer *beam = scanlineClip.sublayers.firstObject;
    [beam removeAnimationForKey:@"sweep"];
    scanlineClip.hidden = reduce;
    glow.hidden = reduce;
    if (reduce) {
        if (settleStart) stopScanline();
        stroke.opacity = tokens.reduced_opacity;
        for (CALayer *layer in panel.contentView.layer.sublayers) [layer removeAnimationForKey:@"reveal"];
        return;
    }
    if (beam && !settleStart) {
        CABasicAnimation *sweep = [CABasicAnimation animationWithKeyPath:@"position.y"];
        sweep.fromValue = @(beam.position.y);
        sweep.toValue = @(tokens.scanline_height / 2);
        sweep.duration = tokens.scanline_duration_sec;
        sweep.beginTime = [beam convertTime:scanStart fromLayer:nil];
        sweep.autoreverses = YES;
        sweep.repeatCount = HUGE_VALF;
        sweep.timingFunction = scanlineTiming(tokens);
        [beam addAnimation:sweep forKey:@"sweep"];
    }
    Motion motion = al_motion(0);
    CFTimeInterval start = scanStart;
    double turns = 0;
    stroke.opacity = motion.level;
    glow.opacity = motion.glow;
    if (settleStart > 0) {
        const double duration = tokens.settle_duration;
        double offset = (settleStart - scanStart) * motion.speed;
        NSMutableArray *angles = [NSMutableArray array];
        NSMutableArray *levels = [NSMutableArray array];
        NSMutableArray *glows = [NSMutableArray array];
        for (int i = 0; i <= 78; ++i) {
            motion = al_motion(duration * i / 78);
            [angles addObject:@(-2 * M_PI * (offset + motion.turns))];
            [levels addObject:@(motion.level)];
            [glows addObject:@(motion.glow)];
        }
        start = settleStart + duration;
        turns = offset + motion.turns;
        stroke.opacity = motion.level;
        glow.opacity = motion.glow;
        if (CACurrentMediaTime() < start) {
            CAMediaTimingFunction *linear = [CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionLinear];
            CAKeyframeAnimation *slow = [CAKeyframeAnimation animationWithKeyPath:@"transform.rotation.z"];
            slow.values = angles;
            slow.timingFunction = linear;
            slow.duration = duration;
            slow.beginTime = [gradient convertTime:settleStart fromLayer:nil];
            [gradient addAnimation:slow forKey:@"slow"];

            CAKeyframeAnimation *dimStroke = [CAKeyframeAnimation animationWithKeyPath:@"opacity"];
            dimStroke.values = levels;
            dimStroke.timingFunction = linear;
            dimStroke.duration = duration;
            dimStroke.beginTime = [stroke convertTime:settleStart fromLayer:nil];
            [stroke addAnimation:dimStroke forKey:@"dimStroke"];

            CAKeyframeAnimation *dimGlow = [CAKeyframeAnimation animationWithKeyPath:@"opacity"];
            dimGlow.values = glows;
            dimGlow.timingFunction = linear;
            dimGlow.duration = duration;
            dimGlow.beginTime = [glow convertTime:settleStart fromLayer:nil];
            [glow addAnimation:dimGlow forKey:@"dimGlow"];
        }
    }
    CABasicAnimation *spin = [CABasicAnimation animationWithKeyPath:@"transform.rotation.z"];
    spin.beginTime = [gradient convertTime:start fromLayer:nil];
    spin.fromValue = @(-2 * M_PI * turns);
    spin.toValue = @(-2 * M_PI * (turns + 1));
    spin.duration = 1 / motion.speed;
    spin.timingFunction = [CAMediaTimingFunction functionWithName:kCAMediaTimingFunctionLinear];
    spin.repeatCount = HUGE_VALF;
    [gradient addAnimation:spin forKey:@"spin"];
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
    BOOL scanning = [frame[@"phase"] isEqual:@"Scanning"];
    BOOL dark = [frame[@"surfaceTone"] isEqual:@"Dark"];
    OverlayTokens surfaceTokens = al_overlay_tokens(dark);
    if ((!active && !scanning) || (scanning && settleStart)) stopSpectrum();
    for (CALayer *old in [root.sublayers copy]) {
        if (old != edge && old != scanlineClip) [old removeFromSuperlayer];
    }
    if (active || scanning) {
        BOOL created = !edge;
        if (created) spectrum(root, surfaceTokens);
        CAGradientLayer *gradient = (CAGradientLayer *)edge.sublayers.firstObject;
        gradient.colors = aurora(surfaceTokens);
        if (scanning) scanline(root, surfaceTokens);
        if (active && !settleStart) {
            settleStart = CACurrentMediaTime();
            fadeScanline(surfaceTokens);
        }
        if (created || active) updateMotion();
    }
    BOOL reduce = NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceMotion;
    CFTimeInterval now = CACurrentMediaTime();
    for (NSDictionary *label in frame[@"labels"]) {
        OverlayTokens boxTokens = al_overlay_tokens([label[@"tone"] isEqual:@"Dark"]);
        CALayer *box = highlightBox(localRect(label[@"source"], bounds.size), bounds.size, boxTokens);
        [root addSublayer:box];
        if (!reduce) {
            double y = fmax(0, fmin(1, [label[@"source"][@"y"] doubleValue]));
            CABasicAnimation *fade = [CABasicAnimation animationWithKeyPath:@"opacity"];
            fade.fromValue = @0;
            fade.toValue = @1;
            fade.beginTime = [box convertTime:now fromLayer:nil]
                + boxTokens.box_reveal_delay_sec
                + y * boxTokens.box_reveal_wave_sec;
            fade.duration = boxTokens.box_reveal_duration_sec;
            fade.fillMode = kCAFillModeBackwards;
            [box addAnimation:fade forKey:@"reveal"];
        }
    }
    if ([frame[@"toast"] isKindOfClass:NSString.class]) {
        CGFloat width = MIN(420, bounds.size.width);
        [root addSublayer:badge(frame[@"toast"], CGRectMake((bounds.size.width - width) / 2,
            MAX(0, bounds.size.height - 58), width, 26), 13, surfaceTokens)];
    }
    [CATransaction commit];
    [panel orderFrontRegardless];
}
