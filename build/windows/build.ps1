$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    $arch = go env GOARCH
    if ($LASTEXITCODE) { throw 'Unable to determine the Go target architecture.' }
    $resource = "applingo_generated_windows_$arch.syso"
    if (Test-Path -LiteralPath $resource) { throw "Resource already exists: $resource" }

    $lock = Get-Item frontend/package-lock.json
    $installedLock = Get-Item frontend/node_modules/.package-lock.json -ErrorAction SilentlyContinue
    if (!$installedLock -or $installedLock.LastWriteTimeUtc -lt $lock.LastWriteTimeUtc) {
        npm --prefix frontend ci --no-audit --no-fund
        if ($LASTEXITCODE) { throw 'Frontend dependency installation failed.' }
    }
    npm --prefix frontend run build
    if ($LASTEXITCODE) { throw 'Frontend build failed.' }

    try {
        go run github.com/wailsapp/wails/v3/cmd/wails3@v3.0.0 generate syso -arch $arch -icon assets/applingo-windows.ico -manifest build/windows/AppLingo.exe.manifest -out $resource
        if ($LASTEXITCODE) { throw 'Windows resource generation failed.' }
        go build -tags production -ldflags '-H=windowsgui' -o bin/AppLingo.exe .
        if ($LASTEXITCODE) { throw 'Windows build failed.' }
    } finally {
        if (Test-Path -LiteralPath $resource) { Remove-Item -LiteralPath $resource }
    }
} finally {
    Pop-Location
}
