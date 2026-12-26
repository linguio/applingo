fn main() {
    #[cfg(target_os = "macos")]
    {
        println!("cargo:rerun-if-changed=src/macos/native.m");
        cc::Build::new()
            .file("src/macos/native.m")
            .flag("-fobjc-arc")
            .flag("-fblocks")
            .compile("applingo_native");
        for framework in [
            "AppKit",
            "ApplicationServices",
            "QuartzCore",
            "Vision",
            "CoreGraphics",
            "CoreText",
            "Foundation",
        ] {
            println!("cargo:rustc-link-lib=framework={framework}");
        }
        println!("cargo:rustc-link-arg=-Wl,-weak_framework,ScreenCaptureKit");
    }
    tauri_build::build()
}
